# Social sign-in

Set FRONTEND_URL to the web origin and OAUTH_API_URL to the public API base including /api/v1. Use the same site for the API and frontend so the browser sends the HttpOnly handoff cookie. Use HTTPS in production. Keep client secrets on the server. Set the frontend VITE_API_URL to that API base or proxy /api/v1 on the web origin. Forward ciFlow and refreshToken cookies and Set-Cookie responses. Exclude callback query strings from proxy access logs.

| Provider | Application | Local redirect URI |
| --- | --- | --- |
| Google | Web OAuth client with openid, profile and email | http://localhost:5000/api/v1/auth/social/google/callback |
| GitHub | OAuth App with read:user and user:email | http://localhost:5000/api/v1/auth/social/github/callback |
| LinkedIn | Sign In with LinkedIn using OpenID Connect with openid, profile and email | http://localhost:5000/api/v1/auth/social/linkedin/callback |

Replace the local API prefix with OAUTH_API_URL for each environment. Set each configured provider's ID and SECRET from backend/.env.example in the server environment and restart. Verify GET /api/v1/auth/social lists the enabled providers. Before release, test consent, cancellation, profile submission, duplicate registration and returning sign-in with a test account on each provider. Never put secrets into Vite variables.

The API requires a verified email and stable provider ID. Existing email accounts must use their original method. Only the first visit asks for a name and career stage. Selecting Recruiter does not grant permissions. Browser registrations require both fields. Legacy password API clients may omit them. The ten-minute handoff is single-use. Ensure the User socialId unique sparse index and SocialFlow expiry index exist when using manual MongoDB index management.

Account background photo 1486406146926-c627a92ad1ab and tour photography come from images.unsplash.com with the photo IDs in frontend/public/tour. Provider icons come from Devicon (MIT) at https://github.com/devicons/devicon.
