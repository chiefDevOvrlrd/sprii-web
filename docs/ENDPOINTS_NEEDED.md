# Endpoints the front end needs

Checked against sprii-api docs/API.md. Signup, sign-out, me, slug check, create store, go-live and the public catalog exist.

- Store: update name, address, plan and channel before go-live; business type; logo upload; theme and template
- Billing: choose quarterly or yearly, extra channel, Sprii AI, trial and grace dates, payment link
- AI: save and test own key, usage
- Products and categories: list, create, update, delete, image upload, stock
- Delivery: areas and prices, quote request, owner's quote reply
- Checkout: create order with bank transfer, store's account details, proof upload
- Orders: list, detail, mark paid or shipped, customer tracking
- Channels: WhatsApp linking (QR or pairing code), Telegram token, status, relink, disconnect
- Hero: upload a photo or short video (with size limit and poster image), and return its URL with the public store data
- KYC: the payment partner (SafeGot) collects documents in its own flow. We need a verification link, the store's status, and the payment methods allowed
