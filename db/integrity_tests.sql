-- Pennyguin integrity tests, Check-in 2
-- Every statement below must be rejected.
-- Run with:  sqlite3 :memory: ".read db/schema.sql" ".read db/seed.sql" ".read db/integrity_tests.sql"

.echo on

-- T1. An expense in a month the user has not set up (December)
INSERT INTO expenses (user_id, amount, merchant, logged_at)
VALUES (1, 20.00, 'Chipotle', '2026-12-01 12:00');

-- T2. Editing a saved expense
UPDATE expenses SET amount = 89.90 WHERE expense_id = 20;

-- T3. Deleting a saved emergency
DELETE FROM emergencies WHERE emergency_id = 1;

-- T4. A second hat for Maya
INSERT INTO purchases VALUES (1, 2, '2026-11-10 09:00');   -- buy Top Hat (allowed)
INSERT INTO equipped VALUES (1, 'hat', 2);                 -- wear it as a second hat

-- T5. Equipping an item Maya does not own (Rain Boots, in her empty feet slot)
INSERT INTO equipped VALUES (1, 'feet', 7);

-- T6. Wearing the Bow Tie in the wrong slot
INSERT INTO equipped VALUES (1, 'feet', 8);

-- T7. Buying the same item twice
INSERT INTO purchases VALUES (1, 1, '2026-11-10 09:05');

-- T8. A second account with the same email (different capitalization)
INSERT INTO users VALUES (3, 'Maya@Example.com', 'maya_two', 'hash_000000');

-- T9. A second penguin for Maya
INSERT INTO penguins VALUES (3, 1, 'Pebble Jr', 'Pink');

-- T10. Two rent amounts starting in the same month
INSERT INTO bill_amounts VALUES (1, '2026-10', 1500.00);

-- T11. Setting up the same month twice
INSERT INTO budget_months VALUES (9, 1, '2026-11', 3400.00, 300.00);
