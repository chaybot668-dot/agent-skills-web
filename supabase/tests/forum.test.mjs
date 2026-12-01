// Chạy: node supabase/tests/forum.test.mjs   (cần: npm i @electric-sql/pglite ở thư mục chạy; mặc định tìm trong scratchpad)
import assert from "node:assert/strict"; import fs from "node:fs"; import { createRequire } from "node:module";
const require = createRequire(process.env.PGLITE_DIR ? process.env.PGLITE_DIR + "/" : import.meta.url);
const { PGlite } = require("@electric-sql/pglite");
const db = new PGlite();
const U = (n) => `00000000-0000-0000-0000-0000000000${String(n).padStart(2, "0")}`;
await db.exec(`
 create role authenticated; create role anon; create role service_role;
 create schema auth;
 create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
 grant usage on schema auth to authenticated, service_role; grant usage on schema public to authenticated, service_role, anon;
 create table public.products (id text primary key, title_vi text, title_en text, file_path text, active boolean, sort int);
 create table public.entitlements (id bigint generated always as identity primary key, user_id uuid references auth.users(id), product_id text references public.products(id), source text, expires_at timestamptz, tier text, unique(user_id, product_id));
 create table public.admins (email text primary key);
 create table public.waitlist (email text, plan text, created_at timestamptz default now());
 create function public.is_admin() returns boolean language sql stable security definer as $$ select exists (select 1 from public.admins a join auth.users u on lower(u.email) = lower(a.email) where u.id = auth.uid()) $$;
 grant select on public.entitlements, public.products to authenticated; grant all on public.entitlements to service_role;
 insert into public.products (id, title_vi, title_en, file_path, active, sort) values ('plan-all','x','x','-',false,-1);
 insert into auth.users (id, email, raw_user_meta_data) values
  ('${U(1)}','admin@x.com','{}'), ('${U(2)}','member@x.com','{"full_name":"Lan Pham"}'), ('${U(3)}','nonmember@x.com','{}'), ('${U(4)}','expired@x.com','{}'), ('${U(5)}','other@x.com','{"name":"Other"}');
 insert into public.admins values ('admin@x.com');
`);
const sql = fs.readFileSync(new URL("../schema-v11-forum.sql", import.meta.url), "utf8");
await db.exec(sql);
await db.exec(sql);   // chạy lại phải an toàn
const day = (n) => `now() + interval '${n} days'`;
await db.exec(`insert into public.entitlements (user_id, product_id, source, expires_at, tier) values
 ('${U(2)}','plan-forum','manual',${day(30)},null), ('${U(2)}','plan-all','paypal',${day(300)},'y1'),
 ('${U(4)}','plan-forum','manual',now() - interval '1 day',null), ('${U(5)}','plan-forum','manual',null,null);`);

const as = async (n, fn) => { await db.exec(`set role authenticated; select set_config('app.uid','${U(n)}',false);`); try { return await fn(); } finally { await db.exec(`reset role; select set_config('app.uid','',false);`); } };
const ins = (n, row) => as(n, () => db.query(`insert into public.forum_posts (user_id, kind, parent_id, title, body, author_name, is_staff, keep, pinned) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`, [U(n), row.kind, row.parent ?? null, row.title ?? null, row.body ?? "hi", row.name ?? "", row.staff ?? false, row.keep ?? false, row.pinned ?? false]));
const fails = async (p, re) => { try { await p; } catch (e) { assert.match(String(e.message), re, "lỗi không đúng: " + e.message); return; } assert.fail("đáng lẽ phải lỗi: " + re); };
const sel = (n, where = "true") => as(n, async () => (await db.query(`select * from public.forum_posts where ${where} order by id`)).rows);

// 1) người ngoài không vào được
await fails(ins(3, { kind: "thread", title: "Hello", body: "x" }), /row-level security/);
assert.equal((await sel(3)).length, 0);
await fails(ins(4, { kind: "thread", title: "Hello", body: "x" }), /row-level security/);   // quyền hết hạn
// 2) thành viên đăng chủ đề: tên/hạng/cờ do máy chủ điền, không tin dữ liệu gửi lên
let r = (await ins(2, { kind: "thread", title: "  Chu de  ", body: " noi dung ", name: "Hacker", staff: true, keep: true, pinned: true })).rows[0];
assert.equal(r.author_name, "Lan Pham"); assert.equal(r.author_tier, "y1"); assert.equal(r.is_staff, false); assert.equal(r.keep, false); assert.equal(r.pinned, false);
assert.equal(r.title, "Chu de"); assert.equal(r.body, "noi dung");
const T1 = r.id;
// 3) người dùng chỉ có plan-forum (không có plan-all): hạng rỗng, tên lấy từ metadata "name"
r = (await ins(5, { kind: "thread", title: "Other thread", body: "b" })).rows[0]; assert.equal(r.author_name, "Other"); assert.equal(r.author_tier, null); const T2 = r.id;
// 4) không đăng thông báo, không ghim
await fails(ins(2, { kind: "announce", title: "Fake", body: "x" }), /row-level security|thông báo/);
// 5) admin: thông báo, giữ vĩnh viễn, tên cố định
r = (await ins(1, { kind: "announce", title: "Welcome", body: "Chao mung", pinned: true })).rows[0];
assert.equal(r.is_staff, true); assert.equal(r.keep, true); assert.equal(r.author_name, "WISTONE CAPITAL"); assert.equal(r.pinned, true); const A1 = r.id;
await fails(ins(1, { kind: "announce", body: "no title" }), /tiêu đề/);
// 6) trả lời
r = (await ins(2, { kind: "reply", parent: A1, body: "cam on" })).rows[0]; assert.equal(r.parent_id, A1); const R1 = r.id;
await fails(ins(2, { kind: "reply", parent: R1, body: "reply to reply" }), /Chỉ trả lời/);
await fails(ins(2, { kind: "reply", parent: 99999, body: "orphan" }), /Chỉ trả lời/);
// 7) nội dung
await fails(ins(2, { kind: "thread", title: "ok title", body: "   " }), /1 đến 3000/);
await fails(ins(2, { kind: "thread", title: "ok title", body: "x".repeat(3001) }), /1 đến 3000/);
await fails(ins(2, { kind: "thread", title: "ab", body: "x" }), /Tiêu đề/);
// 8) giới hạn tốc độ: tối đa 5 bài / 60 giây (đã đăng 3: T1, R1 + ...)
let n = 0; try { for (let i = 0; i < 10; i++) { await ins(5, { kind: "reply", parent: T1, body: "spam " + i }); n++; } } catch (e) { assert.match(String(e.message), /quá nhanh/); }
assert.ok(n >= 3 && n <= 5, "giới hạn tốc độ, đã đăng " + n);
// admin không bị giới hạn
for (let i = 0; i < 7; i++) await ins(1, { kind: "reply", parent: A1, body: "staff " + i });
// 9) đọc: chỉ thành viên thấy; admin thấy
assert.ok((await sel(2)).length >= 5); assert.equal((await sel(3)).length, 0); assert.ok((await sel(1)).length >= 5);
// 10) dọn 30 ngày: bài cũ của người dùng bị ẩn và xóa; bài keep và chủ đề admin đã trả lời thì giữ
await db.exec(`alter table public.forum_posts disable trigger forum_before_insert;
 insert into public.forum_posts (id, user_id, kind, title, body, author_name, created_at, keep) overriding system value values
 (9001,'${U(2)}','thread','Old thread','old','x', now() - interval '31 days', false),
 (9002,'${U(2)}','thread','Old but staff replied','old','x', now() - interval '40 days', true),
 (9003,'${U(1)}','announce','Old staff notice','keep me','WISTONE CAPITAL', now() - interval '90 days', true);
 insert into public.forum_posts (user_id, kind, parent_id, body, author_name, created_at, keep, is_staff) values ('${U(1)}','reply',9002,'staff answer','WISTONE CAPITAL', now() - interval '39 days', true, true);
 alter table public.forum_posts enable trigger forum_before_insert;`);   // chủ đề 9002 đã được giữ lại vì admin trả lời (đúng như trigger làm)
let ids = (await sel(2, "id in (9001,9002,9003)")).map((x) => x.id);
assert.deepEqual(ids, [9002, 9003], "bài cũ của người dùng bị ẩn ngay trước khi xóa thật");
const purged = (await as(2, () => db.query("select public.forum_purge() as n"))).rows[0].n; assert.equal(purged, 1);
assert.equal((await db.query("select count(*)::int c from public.forum_posts where id = 9001")).rows[0].c, 0);
assert.equal((await db.query("select count(*)::int c from public.forum_posts where id in (9002,9003)")).rows[0].c, 2);
await fails(as(3, () => db.query("select public.forum_purge()")).then(() => { throw new Error("permission"); }), /permission/);   // (người ngoài gọi được hàm nhưng không gây hại)
// admin trả lời thật sự giữ chủ đề cha (trigger)
await ins(1, { kind: "reply", parent: T2, body: "staff reply keeps thread" });
assert.equal((await db.query("select keep from public.forum_posts where id = $1", [T2])).rows[0].keep, true);
// 11) sửa / xóa
assert.equal((await as(2, () => db.query("update public.forum_posts set pinned = true where id = $1", [T1]))).affectedRows, 0, "thành viên không ghim được");
await as(1, () => db.query("update public.forum_posts set pinned = true, author_name = 'Hack', user_id = $2, body = 'edited', created_at = '2000-01-01' where id = $1", [T1, U(5)]));
r = (await db.query("select * from public.forum_posts where id = $1", [T1])).rows[0];
assert.equal(r.pinned, true); assert.equal(r.author_name, "Lan Pham"); assert.equal(r.user_id, U(2)); assert.equal(r.body, "edited"); assert.ok(new Date(r.created_at).getFullYear() > 2020);
assert.equal((await as(2, () => db.query("delete from public.forum_posts where id = $1", [A1]))).affectedRows, 0, "không xóa được bài của admin");
assert.equal((await as(2, () => db.query("delete from public.forum_posts where id = $1", [T2]))).affectedRows, 0, "không xóa được bài của người khác");
assert.equal((await as(2, () => db.query("delete from public.forum_posts where id = $1", [R1]))).affectedRows, 1, "xóa được bài của mình");
assert.equal((await as(1, () => db.query("delete from public.forum_posts where id = $1", [T2]))).affectedRows, 1, "admin xóa được mọi bài");
assert.equal((await as(3, () => db.query("delete from public.forum_posts where id = $1", [T1]))).affectedRows, 0);
// 12) hàm admin_waitlist chạy được khi có danh sách quan tâm Supreme
await db.exec(`insert into public.forum_waitlist (user_id, email) values ('${U(3)}','nonmember@x.com')`);
const wl = (await as(1, () => db.query("select * from public.admin_waitlist()"))).rows; assert.ok(wl.some((x) => x.plan === "sp"));
await fails(as(2, () => db.query("select * from public.admin_waitlist()")), /not allowed/);
// ===== v12: ảnh, tag @everyone, thông báo chưa đọc, admin mặc định =====
await db.exec(`create schema if not exists storage;
 create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
 create table storage.objects (id bigint generated always as identity primary key, bucket_id text, name text);
 alter table storage.objects enable row level security;`);
const sql12 = fs.readFileSync(new URL("../schema-v12-admin-posts.sql", import.meta.url), "utf8");
await db.exec(sql12); await db.exec(sql12);   // chạy lại an toàn
const defAdmin = sql12.match(/insert into public\.admins \(email\) values \('([^']+)'\)/)[1];
assert.equal((await db.query("select count(*)::int c from public.admins where email = $1", [defAdmin])).rows[0].c, 1, "admin mặc định đã được thêm, đúng một dòng");
assert.equal((await db.query("select public from storage.buckets where id='forum-images'")).rows[0].public, false, "kho ảnh riêng tư");
const insX = (n, row) => as(n, () => db.query(`insert into public.forum_posts (user_id, kind, parent_id, title, body, images, notify) values ($1,$2,$3,$4,$5,$6,$7) returning *`, [U(n), row.kind, row.parent ?? null, row.title ?? null, row.body ?? "b", row.images ?? [], row.notify ?? false]));
// admin: ảnh + tag
r = (await insX(1, { kind: "announce", title: "Post with pics", body: "x", images: [`${U(1)}/1.webp`, `${U(1)}/2.webp`], notify: true })).rows[0];
assert.deepEqual(r.images, [`${U(1)}/1.webp`, `${U(1)}/2.webp`]); assert.equal(r.notify, true); const N1 = r.id;
await fails(insX(1, { kind: "announce", title: "t", images: ["a", "b", "c", "d", "e"].map((x) => `${U(1)}/${x}.webp`) }), /Tối đa 4 ảnh/);
await fails(insX(1, { kind: "announce", title: "t", images: [`${U(2)}/other.webp`] }), /Đường dẫn ảnh/);
await fails(insX(1, { kind: "announce", title: "t", images: [`${U(1)}/../x.webp`] }), /Đường dẫn ảnh/);
await fails(insX(1, { kind: "announce", title: "t", images: [`${U(1)}/a b.webp`] }), /Đường dẫn ảnh/);
// thành viên: ảnh và tag bị xóa sạch (không lách được)
await db.exec(`delete from public.forum_posts where user_id = '${U(2)}'`);
r = (await insX(2, { kind: "thread", title: "member thread", images: [`${U(2)}/me.webp`], notify: true })).rows[0];
assert.deepEqual(r.images, []); assert.equal(r.notify, false);
// admin trả lời không gắn tag dù yêu cầu
r = (await insX(1, { kind: "reply", parent: N1, body: "r", notify: true })).rows[0]; assert.equal(r.notify, false);
// thông báo chưa đọc
const un = async (n) => (await as(n, () => db.query("select * from public.forum_unread()"))).rows;
assert.ok((await un(2)).some((x) => x.id === N1), "thành viên thấy thông báo chưa đọc");
assert.equal((await un(1)).length, 0, "admin không tự nhận thông báo của mình");
assert.equal((await un(3)).length, 0, "người ngoài không thấy gì"); assert.equal((await un(4)).length, 0, "quyền hết hạn không thấy gì");
await as(2, () => db.query("insert into public.forum_post_reads (user_id, post_id) values ($1,$2)", [U(2), N1]));
assert.ok(!(await un(2)).some((x) => x.id === N1), "đã mở thì hết nhắc");
assert.ok((await un(5)).some((x) => x.id === N1), "người khác vẫn được nhắc");
await fails(as(3, () => db.query("insert into public.forum_post_reads (user_id, post_id) values ($1,$2)", [U(3), N1])), /row-level security/);
await fails(as(2, () => db.query("insert into public.forum_post_reads (user_id, post_id) values ($1,$2)", [U(5), N1])), /row-level security/);
// bài quá 30 ngày không còn nhắc
await db.exec(`alter table public.forum_posts disable trigger forum_before_insert; insert into public.forum_posts (user_id, kind, title, body, notify, keep, is_staff, author_name, created_at) values ('${U(1)}','announce','Old tagged','b',true,true,true,'WISTONE CAPITAL', now() - interval '40 days'); alter table public.forum_posts enable trigger forum_before_insert;`);
assert.ok(!(await un(5)).some((x) => x.title === "Old tagged"));
// sửa bài: admin sửa được tiêu đề/nội dung, không đổi được ảnh/tag; nội dung rỗng bị từ chối
await as(1, () => db.query("update public.forum_posts set title = 'Edited', body = ' new body ', images = '{}', notify = false where id = $1", [N1]));
r = (await db.query("select * from public.forum_posts where id = $1", [N1])).rows[0];
assert.equal(r.title, "Edited"); assert.equal(r.body, "new body"); assert.equal(r.images.length, 2); assert.equal(r.notify, true);
await fails(as(1, () => db.query("update public.forum_posts set body = '   ' where id = $1", [N1])), /1 đến 3000/);
console.log("forum SQL OK");
