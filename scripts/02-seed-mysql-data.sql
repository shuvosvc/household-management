USE household_manager;

-- Insert default expense categories
INSERT INTO expense_categories (name, color, icon) VALUES
('Groceries', '#10b981', 'shopping-cart'),
('Rent', '#f59e0b', 'home'),
('Utilities', '#3b82f6', 'zap'),
('Internet', '#8b5cf6', 'wifi'),
('Transportation', '#ef4444', 'car'),
('Entertainment', '#ec4899', 'film'),
('Healthcare', '#06b6d4', 'heart'),
('Other', '#6b7280', 'more-horizontal');
