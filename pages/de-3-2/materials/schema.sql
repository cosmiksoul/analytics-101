CREATE TABLE categories (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL
);
CREATE TABLE products (
    id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    list_price INTEGER NOT NULL CHECK (list_price >= 0)
);
CREATE TABLE orders (
    id INTEGER PRIMARY KEY, day DATE NOT NULL
);
CREATE TABLE lines (
    order_id INTEGER NOT NULL REFERENCES orders(id),
    line_no INTEGER NOT NULL,
    product_id INTEGER NOT NULL REFERENCES products(id),
    qty INTEGER NOT NULL CHECK (qty > 0),
    sale_price INTEGER NOT NULL CHECK (sale_price >= 0),
    PRIMARY KEY (order_id, line_no)
);
INSERT INTO categories VALUES (7,'Текстиль');
INSERT INTO products VALUES (4,'P04',7,1120);
INSERT INTO orders VALUES (1068,'2026-03-08'), (9001,'2026-03-09');
INSERT INTO lines VALUES (1068,1,4,1,1120), (9001,1,4,1,900);
