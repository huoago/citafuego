-- Open the four PEN gift SKUs for real checkout (operator-approved small-payment verification).
-- Historical orders retain their original amounts.
update public.gift_products as product
set active = true
from (values
  ('GIFT_THEME_PREMIUM'),
  ('GIFT_CALENDAR_GOLD'),
  ('GIFT_SECRET_SANTA_PREMIUM'),
  ('GIFT_MEMORY_BOOK_HD')
) as open(sku)
where product.id = open.sku;
