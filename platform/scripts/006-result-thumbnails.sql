-- Only the normalized WebP, never the original upload.
alter table results add column if not exists thumbnail bytea;
