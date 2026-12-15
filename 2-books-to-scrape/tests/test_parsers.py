"""Offline tests for the pure parsing functions of the scrapers (no network, no keys).

Run from the project folder:  python -m unittest discover -s tests -v
"""
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "scraper"))

from collect_flights import parse_day_price, parse_offer  # noqa: E402
from scrape_books import parse_listing, parse_product  # noqa: E402
from scrape_gru_airlines import parse_table  # noqa: E402


def fixture(name: str) -> str:
    return (HERE / "fixtures" / name).read_text(encoding="utf-8")


class BooksParserTest(unittest.TestCase):
    def test_listing_returns_absolute_product_urls(self):
        page = "https://books.toscrape.com/catalogue/page-1.html"
        self.assertEqual(parse_listing(fixture("book_listing.html"), page), [
            "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
            "https://books.toscrape.com/catalogue/tipping-the-velvet_999/index.html",
        ])

    def test_product_page_becomes_one_observation(self):
        url = "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html"
        row = parse_product(fixture("book_product.html"), url)
        self.assertEqual(row["title"], "A Light in the Attic")
        self.assertEqual(row["category"], "Poetry")
        self.assertEqual((row["price"], row["currency"]), (51.77, "GBP"))
        self.assertEqual((row["in_stock"], row["stock_count"]), (True, 22))
        self.assertEqual(row["rating"], 3)
        self.assertTrue(row["scraped_at"].endswith("+00:00"))

    def test_unparseable_price_raises(self):
        html = fixture("book_product.html").replace("£51.77", "sold out")
        with self.assertRaises(ValueError):
            parse_product(html, "https://example.test")


class AirlineTableTest(unittest.TestCase):
    def setUp(self):
        self.rows = parse_table(fixture("gru_airlines.html"))

    def test_footnotes_are_removed_and_header_row_skipped(self):
        self.assertIn({"airline": "Lufthansa", "origin_city": "Munich", "note": None}, self.rows)
        self.assertNotIn("Airlines", [row["airline"] for row in self.rows])

    def test_seasonal_label_applies_to_the_following_cities(self):
        argentina = [row for row in self.rows if row["airline"] == "Aerolíneas Argentinas"]
        self.assertEqual([(row["origin_city"], row["note"]) for row in argentina], [
            ("Buenos Aires–Aeroparque", None),
            ("Córdoba", None),
            ("Punta del Este", "seasonal"),
        ])

    def test_bracket_text_becomes_a_note(self):
        self.assertIn({"airline": "Example Air", "origin_city": "Lisbon",
                       "note": "begins 5 June 2027"}, self.rows)

    def test_missing_table_raises(self):
        with self.assertRaises(ValueError):
            parse_table("<html><body>No table here</body></html>")


class IgnavParserTest(unittest.TestCase):
    # Minimal one-way itinerary with the fields parse_offer reads (shape of the Ignav API).
    ITINERARY = {
        "ignav_id": "abc123",
        "price": {"amount": 611.0, "currency": "USD"},
        "outbound": {
            "carrier": "LH",
            "duration_minutes": 960,
            "segments": [
                {"departure_time_local": "2027-01-20T12:00:00", "arrival_time_local": "2027-01-20T14:00:00"},
                {"departure_time_local": "2027-01-20T16:00:00", "arrival_time_local": "2027-01-21T04:00:00"},
            ],
        },
    }

    def test_offer_counts_stops_and_takes_first_and_last_segment_times(self):
        offer = parse_offer(self.ITINERARY, "2027-01-20")
        self.assertEqual(offer["stops"], 1)
        self.assertEqual(offer["departs_local"], "2027-01-20T12:00:00")
        self.assertEqual(offer["arrives_local"], "2027-01-21T04:00:00")
        self.assertEqual((offer["price"], offer["currency"]), (611.0, "USD"))

    def test_day_without_fare_keeps_a_null_price(self):
        self.assertEqual(parse_day_price({"departure_date": "2027-01-10", "price": None}), {
            "departure_date": "2027-01-10", "price": None, "currency": "USD", "price_status": None})

    def test_day_with_fare(self):
        entry = {"departure_date": "2027-01-20",
                 "price": {"amount": 611.0, "currency": "USD", "status": "unverified"}}
        self.assertEqual(parse_day_price(entry)["price_status"], "unverified")


if __name__ == "__main__":
    unittest.main()
