-- Set the minimum positive PEN list price. Order amounts and USD prices are historical or separate.
update public.gift_products
set price_minor_pen = 500
where price_minor_pen between 1 and 499;
