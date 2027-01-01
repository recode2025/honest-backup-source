-- The web server and Prisma use a dedicated database owner, never the cluster administrator.
\set ON_ERROR_STOP on
\getenv app_password HONEST_DB_PASSWORD
CREATE ROLE honest LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'app_password';
ALTER DATABASE honest_website OWNER TO honest;
