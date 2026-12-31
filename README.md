# sprii-web

    npm install
    NEXT_PUBLIC_MOCK_API=1 npm run dev                      # mock data
    NEXT_PUBLIC_API_URL=https://your-api-host npm run dev   # real API

Then open /signup.

The API needs `SPRII_SIGNUP_ENABLED=true`, `sql/008_signup.sql` applied, and this site's exact origin in `SPRII_WEB_ORIGINS`.
