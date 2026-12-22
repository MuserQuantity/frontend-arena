-- Expand prompt categories and migrate renamed legacy categories idempotently.
alter table prompts alter column category set default '官网与落地页';
update prompts set category = '官网与落地页' where category = '前端页面';
update prompts set category = '网页游戏' where category = '小游戏';
