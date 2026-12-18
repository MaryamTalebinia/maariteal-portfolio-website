import os
import unittest
from unittest.mock import patch, MagicMock
from api import contact

GOOD = {"name":"Test visitor","email":"test@example.com","projectType":"Brand identity",
        "description":"Synthetic test inquiry", "timeline":"March","budget":"Optional"}

class TestContact(unittest.TestCase):
    def test_validate(self):
        self.assertEqual(contact.validate(GOOD), GOOD)
        for payload in ({**GOOD, "email":"invalid"}, {**GOOD, "website":"spam"}, {**GOOD,"description":""},
                        {**GOOD, "email":"a@example.com\r\nBcc: other@example.com"}, {**GOOD,"to":"other@example.com"}):
            with self.assertRaises(ValueError):
                contact.validate(payload)
    def test_disabled_default(self):
        with patch.dict(os.environ, {"CONTACT_SMTP_ENABLED":"false", "SMTP_PASSWORD": "fake"}):
            self.assertFalse(contact.configured())
    def test_smtp_mock(self):
        with patch.dict(os.environ, {"SMTP_PASSWORD":"synthetic"}), patch.object(contact, "PORT", "465"), patch.object(contact.smtplib,"SMTP_SSL") as mock:
            connection = mock.return_value
            connection.send_message.return_value = {}
            contact.send_mail(GOOD)
            connection.login.assert_called_once_with(contact.INBOX, "synthetic")
            message = connection.send_message.call_args.args[0]
            self.assertEqual(message["To"],contact.INBOX)
            self.assertEqual(message["From"],contact.INBOX)
            self.assertEqual(message["Reply-To"],GOOD["email"])
            self.assertIn(GOOD["description"],message.get_content())
    def test_rate_limit(self):
        for i in range(5): self.assertTrue(contact.rate_allowed("test-client"))
        self.assertFalse(contact.rate_allowed("test-client"))

if __name__=="__main__":
    unittest.main()
