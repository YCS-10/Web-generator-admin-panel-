import unittest
from unittest.mock import MagicMock, patch
from bs4 import BeautifulSoup
from ecom_scrapper_tool.scraper.extractor import _find_price_fallback, extract_raw_product
from ecom_scrapper_tool.scraper.utils import check_url_accessibility, pick_first, parse_price
from ecom_scrapper_tool.scraper.crawler import looks_like_listing_url, looks_like_product_url
from ecom_scrapper_tool.scraper.normalizer import map_raw_to_csv_row

class TestScraperLogic(unittest.TestCase):

    def test_price_fallback_selectors(self):
        html = '<div class="current-price">₹1,299.00</div>'
        soup = BeautifulSoup(html, "lxml")
        price = _find_price_fallback(soup)
        self.assertEqual(price, "₹1,299.00")

        html = '<span class="price-item--sale">$45.00</span>'
        soup = BeautifulSoup(html, "lxml")
        price = _find_price_fallback(soup)
        self.assertEqual(price, "$45.00")

    def test_unique_images(self):
        # Mock browser and page for extract_raw_product
        mock_browser = MagicMock()
        mock_page = MagicMock()
        mock_browser.new_page.return_value = mock_page
        mock_page.content.return_value = """
            <html>
                <img src="http://example.com/img1.jpg?v=1">
                <img src="http://example.com/img1.jpg?v=2">
                <img src="http://example.com/img2.jpg">
                <img src="data:image/png;base64,123">
            </html>
        """
        
        with patch('ecom_scrapper_tool.scraper.extractor.BeautifulSoup') as mock_bs:
            mock_soup = MagicMock()
            mock_bs.return_value = mock_soup
            mock_img1 = MagicMock()
            mock_img1.get.side_effect = lambda x: "http://example.com/img1.jpg?v=1" if x == "src" else None
            mock_img2 = MagicMock()
            mock_img2.get.side_effect = lambda x: "http://example.com/img1.jpg?v=2" if x == "src" else None
            mock_img3 = MagicMock()
            mock_img3.get.side_effect = lambda x: "http://example.com/img2.jpg" if x == "src" else None
            mock_img4 = MagicMock()
            mock_img4.get.side_effect = lambda x: "data:image/png;base64,123" if x == "src" else None
            
            mock_soup.select.return_value = [mock_img1, mock_img2, mock_img3, mock_img4]
            mock_soup.title = None
            mock_soup.select_one.return_value = None
            
            result = extract_raw_product(mock_browser, "http://example.com")
            # img1.jpg?v=1 and img1.jpg?v=2 should be treated as same (img1.jpg)
            # So only img1.jpg?v=1 and img2.jpg should be kept.
            images = result["images"]
            self.assertEqual(len(images), 2)
            self.assertIn("http://example.com/img1.jpg?v=1", images)
            self.assertIn("http://example.com/img2.jpg", images)

    @patch('requests.head')
    @patch('requests.get')
    def test_url_accessibility(self, mock_get, mock_head):
        # Case 1: HEAD returns 200
        mock_head.return_value.status_code = 200
        self.assertTrue(check_url_accessibility("http://valid.com/img.jpg"))

        # Case 2: HEAD fails, GET returns 200
        mock_head.side_effect = Exception("error")
        mock_get.return_value.status_code = 200
        self.assertTrue(check_url_accessibility("http://valid-get.com/img.jpg"))

        # Case 3: Both fail
        mock_get.side_effect = Exception("error")
        self.assertFalse(check_url_accessibility("http://invalid.com/img.jpg"))

    def test_normalizer_mrp_zero(self):
        raw = {
            "jsonld_product": {
                "offers": {"price": "0.00"}
            },
            "h1": "Test Product",
            "images": ["http://ex.com/img.jpg"]
        }
        row = map_raw_to_csv_row(raw)
        self.assertEqual(row["mrp"], 0.0)

    def test_parse_price_robustness(self):
        from decimal import Decimal
        self.assertEqual(parse_price("$19.99"), Decimal("19.99"))
        self.assertEqual(parse_price("USD 25.00"), Decimal("25.00"))
        self.assertEqual(parse_price("Was $100 Now $80"), Decimal("80.00"))
        self.assertEqual(parse_price("Price: 45.50"), Decimal("45.50"))
        self.assertEqual(parse_price("1,299.99"), Decimal("1299.99"))
        self.assertEqual(parse_price("No price"), None)

    def test_crawler_hints(self):
        # Listing hints
        self.assertTrue(looks_like_listing_url("http://ex.com/collections/all"))
        self.assertTrue(looks_like_listing_url("http://ex.com/products/men"))
        self.assertTrue(looks_like_listing_url("http://ex.com/catalog"))
        
        # Product hints
        self.assertTrue(looks_like_product_url("http://ex.com/products/blue-shirt"))
        self.assertTrue(looks_like_product_url("http://ex.com/item/123"))
        
        # Non-product hints check (cart should be skipped)
        self.assertFalse(looks_like_product_url("http://ex.com/cart"))
        self.assertFalse(looks_like_listing_url("http://ex.com/login"))

if __name__ == "__main__":
    unittest.main()
