USE household_manager;

-- Check if tables exist
SHOW TABLES;

-- Check table structures
DESCRIBE users;
DESCRIBE households;
DESCRIBE household_members;
DESCRIBE invitations;
DESCRIBE expense_categories;

-- Check if there's any data
SELECT COUNT(*) as user_count FROM users;
SELECT COUNT(*) as household_count FROM households;
SELECT COUNT(*) as member_count FROM household_members;
SELECT COUNT(*) as invitation_count FROM invitations;
SELECT COUNT(*) as category_count FROM expense_categories;
