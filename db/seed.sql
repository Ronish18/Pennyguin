-- Pennyguin sample data, Check-in 2
-- Same facts as docs/checkin-2/sample-data.md. "Today" is 2026-11-10.

PRAGMA foreign_keys = ON;

INSERT INTO colors VALUES ('Blue'), ('Yellow'), ('Pink'), ('Green'), ('Purple');

INSERT INTO slots VALUES ('hat'), ('face'), ('hand'), ('feet'), ('torso');

INSERT INTO mood_bands VALUES
 ('Happy', 75), ('Content', 50), ('Tired', 25), ('Exhausted', 0);

INSERT INTO users VALUES
 (1, 'maya@example.com',  'maya_k',  'hash_9f2c41'),
 (2, 'devon@example.com', 'devon_p', 'hash_b71e08');

INSERT INTO penguins VALUES
 (1, 1, 'Pebble',  'Blue'),
 (2, 2, 'Waddles', 'Yellow');

INSERT INTO budget_months VALUES
 (1, 1, '2026-06', 3200.00, 200.00),
 (2, 1, '2026-07', 3200.00, 200.00),
 (3, 1, '2026-08', 3200.00, 200.00),
 (4, 1, '2026-09', 3200.00, 300.00),
 (5, 1, '2026-10', 3400.00, 300.00),
 (6, 1, '2026-11', 3400.00, 300.00),
 (7, 2, '2026-10', 2600.00, 150.00),
 (8, 2, '2026-11', 2600.00, 150.00);

INSERT INTO bills VALUES
 (1, 1, 'Rent'), (2, 1, 'Electric'), (3, 1, 'Phone'),
 (4, 1, 'Car Insurance'), (5, 1, 'Netflix'), (6, 1, 'Spotify'),
 (7, 2, 'Rent'), (8, 2, 'Phone'), (9, 2, 'Gym');

INSERT INTO bill_amounts VALUES
 (1, '2026-06', 1400.00),
 (1, '2026-10', 1450.00),
 (2, '2026-06',  120.00),
 (3, '2026-06',   65.00),
 (4, '2026-06',  140.00),
 (5, '2026-06',   16.00),
 (6, '2026-08',   12.00),
 (7, '2026-10', 1100.00),
 (8, '2026-10',   50.00),
 (9, '2026-10',   30.00);

INSERT INTO expenses (expense_id, user_id, amount, merchant, logged_at) VALUES
 (1,  1,  85.20, 'Dillons',         '2026-06-02 17:48'),
 (2,  1,  13.75, 'Chipotle',        '2026-06-07 12:15'),
 (3,  1,  46.50, 'QuikTrip',        '2026-06-12 08:02'),
 (4,  1, 142.30, 'Target',          '2026-06-20 15:31'),
 (5,  1,  96.40, 'Walmart',         '2026-07-01 18:20'),
 (6,  1,  58.60, 'Olive Garden',    '2026-07-09 19:44'),
 (7,  1, 389.99, 'Best Buy',        '2026-07-15 14:07'),
 (8,  1,  52.00, 'QuikTrip',        '2026-07-22 07:55'),
 (9,  1,  71.30, 'Dillons',         '2026-07-29 17:12'),
 (10, 1,  62.40, 'Dillons',         '2026-08-03 18:05'),
 (11, 1,  14.25, 'Chipotle',        '2026-08-05 12:40'),
 (12, 1,  48.00, 'QuikTrip',        '2026-08-09 08:18'),
 (13, 1, 120.00, 'Concert Tickets', '2026-08-15 21:30'),
 (14, 1, 210.00, 'Target',          '2026-08-21 16:22'),
 (15, 1,  92.35, 'Walmart',         '2026-08-26 18:47'),
 (16, 1,  75.10, 'Dillons',         '2026-09-02 17:36'),
 (17, 1,  22.80, 'Chipotle',        '2026-09-06 12:28'),
 (18, 1,  54.30, 'Olive Garden',    '2026-09-12 19:51'),
 (19, 1,  41.00, 'QuikTrip',        '2026-09-18 07:49'),
 (20, 1, 899.00, 'Apple Store',     '2026-09-20 13:10'),
 (21, 1,  18.40, 'Chipotle',        '2026-09-25 12:03'),
 (22, 1,  64.75, 'Dillons',         '2026-09-28 18:26'),
 (23, 1,  88.65, 'Walmart',         '2026-10-01 18:14'),
 (24, 1,   9.50, 'Starbucks',       '2026-10-02 08:37'),
 (25, 1,  35.00, 'Movie Theater',   '2026-10-03 20:15'),
 (26, 1,  61.80, 'Olive Garden',    '2026-10-14 19:22'),
 (27, 1, 118.45, 'Target',          '2026-10-19 15:45'),
 (28, 1,  79.90, 'Target',          '2026-10-27 17:58'),
 (29, 1,  82.15, 'Walmart',         '2026-11-01 18:33'),
 (30, 1,   7.85, 'Starbucks',       '2026-11-04 08:41'),
 (31, 1,  47.30, 'QuikTrip',        '2026-11-07 07:59'),
 (32, 2,  64.10, 'Aldi',            '2026-10-03 11:20'),
 (33, 2,  22.45, 'Panera',          '2026-10-12 12:47'),
 (34, 2,  35.00, 'Escape Room',     '2026-10-25 19:05'),
 (35, 2,  58.90, 'Aldi',            '2026-11-06 10:52');

INSERT INTO emergencies (emergency_id, user_id, description, amount, logged_at) VALUES
 (1, 1, 'Flat tire', 180.00, '2026-08-11 16:40'),
 (2, 1, 'Vet visit', 520.00, '2026-08-24 10:15');

INSERT INTO shop_items VALUES
 (1,  'Beanie',         'hat',   2),
 (2,  'Top Hat',        'hat',   5),
 (3,  'Sunglasses',     'face',  3),
 (4,  'Monocle',        'face',  4),
 (5,  'Ice Cream Cone', 'hand',  1),
 (6,  'Fishing Rod',    'hand',  3),
 (7,  'Rain Boots',     'feet',  3),
 (8,  'Bow Tie',        'torso', 1),
 (9,  'Scarf',          'torso', 2),
 (10, 'Hoodie',         'torso', 4);

INSERT INTO purchases VALUES
 (1, 1, '2026-08-03 19:10'),
 (1, 3, '2026-09-05 20:02'),
 (1, 8, '2026-11-02 21:15'),
 (2, 8, '2026-11-03 18:30');

INSERT INTO equipped VALUES
 (1, 'hat',   1),
 (1, 'face',  3),
 (2, 'torso', 8);
