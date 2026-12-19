create user if not exists 'store_manager'@'localhost' identified by 'manager123';
grant select, insert, update on store.* to 'store_manager'@'localhost';
revoke update on store.* from 'store_manager'@'localhost';
grant delete on store.sales to 'store_manager'@'localhost';
flush privileges;