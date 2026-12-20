USE fittrack_auth;
CREATE TABLE IF NOT EXISTS nutrition_profiles (
 user_id CHAR(32) PRIMARY KEY REFERENCES users(id),
 height DECIMAL(5,1) NOT NULL, weight DECIMAL(5,1) NOT NULL,
 goal VARCHAR(30) NOT NULL
);
CREATE TABLE IF NOT EXISTS foods (
 id INT AUTO_INCREMENT PRIMARY KEY,
 owner_id CHAR(32) NOT NULL DEFAULT 'shared',
 category VARCHAR(16) NOT NULL, diet VARCHAR(12) NOT NULL,
 name VARCHAR(100) NOT NULL, portion VARCHAR(100) NOT NULL,
 cost DECIMAL(9,2) NOT NULL, kcal DECIMAL(9,2) NOT NULL,
 protein DECIMAL(9,2) NOT NULL, carbs DECIMAL(9,2) NOT NULL, fat DECIMAL(9,2) NOT NULL,
 UNIQUE KEY food_unit (owner_id,name,portion)
);
GRANT SELECT, INSERT, UPDATE ON fittrack_auth.nutrition_profiles TO 'fittrack_app'@'localhost';
GRANT SELECT, INSERT ON fittrack_auth.foods TO 'fittrack_app'@'localhost';
-- Approximate values per serving, INR and grams. Recipes and prices vary.
INSERT IGNORE INTO foods(category,diet,name,portion,cost,kcal,protein,carbs,fat) VALUES
('breakfast','plant','Peanut poha','1 bowl poha, peanuts, peas',22,350,10,53,11),
('breakfast','plant','Besan chilla','2 chillas, tomato chutney',24,320,15,44,9),
('breakfast','plant','Vegetable upma','1 bowl sooji, carrots, peas',20,310,8,49,9),
('breakfast','plant','Idli & sambar','3 idlis, 1 bowl sambar',28,340,12,64,4),
('breakfast','veg','Curd paratha plate','2 aloo parathas, curd',38,480,14,72,15),
('breakfast','mixed','Egg bhurji & roti','2 eggs, 2 rotis, onion',36,410,21,43,17),
('main','plant','Dal chawal','1 cup rice, 1 bowl dal, cucumber',30,450,17,82,6),
('main','plant','Chole & roti','1 bowl chickpeas, 2 rotis, onion',32,490,19,81,10),
('main','plant','Soya masala & rice','40 g soya chunks, tomato, 1 cup rice',34,425,26,66,6),
('main','plant','Moong dal khichdi','1½ bowls rice, moong dal, carrots',26,410,15,72,7),
('main','plant','Rajma chawal','1 bowl rajma, 1 cup rice',35,470,18,86,6),
('main','plant','Matki usal & bhakri','1 bowl moth beans, 1 jowar bhakri',30,430,16,76,7),
('main','veg','Paneer bhurji & roti','80 g paneer, onion, 2 rotis',58,510,23,49,25),
('main','veg','Kadhi chawal','1 bowl curd & besan kadhi, 1 cup rice',37,450,14,70,13),
('main','mixed','Chicken curry & rice','100 g chicken, tomato, 1 cup rice',65,490,34,55,15),
('main','mixed','Egg curry & roti','2 eggs, tomato, 2 rotis',42,450,21,47,20),
('snack','plant','Banana & roasted chana','1 banana, 30 g roasted chana',14,215,7,44,2),
('snack','plant','Peanut chaat','30 g peanuts, onion, lemon',12,190,8,9,14),
('snack','plant','Sweet potato chaat','1 sweet potato, lemon',16,160,3,36,1),
('snack','plant','Moong chaat','1 cup cooked moong, tomato',18,185,12,31,2),
('snack','veg','Banana lassi','1 banana, 1 cup curd',26,240,9,39,6),
('snack','mixed','Boiled eggs','2 eggs',18,145,13,1,10),
('single','plant','Roti','1 medium',5,105,3.5,21,1),
('single','plant','Cooked rice','100 g',5,130,2.7,28,0.3),
('single','plant','Cooked lentils','100 g',10,116,9,20,0.4),
('single','plant','Soya chunks','50 g dry',9,173,26,16.5,0.3),
('single','veg','Paneer','100 g',45,265,18,3,20),
('single','veg','Plain curd','100 g',10,61,3.5,4.7,3.3),
('single','veg','Milk','200 ml',14,122,6.4,9.6,6.6),
('single','mixed','Boiled egg','1 large',9,78,6.3,0.6,5.3),
('single','mixed','Chicken breast','100 g cooked',40,165,31,0,3.6),
('single','plant','Banana','1 medium',6,105,1.3,27,0.4),
('single','plant','Oats','40 g dry',8,152,5,27,3),
('single','plant','Tofu','100 g',30,120,13,3,6),
('single','plant','Peanuts','30 g',6,170,7.7,4.8,14.8),
('single','plant','Cooked chickpeas','100 g',10,164,8.9,27.4,2.6);
