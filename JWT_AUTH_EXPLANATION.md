# JWT Authentication Flow and Frontend Connection

This document explains the JWT Authentication flow implemented in the Spring Boot backend, how to troubleshoot authentication errors (such as `403 Forbidden`), and how to connect the backend authentication system to the React frontend.

---

## 1. Backend JWT Authentication Flow

The backend handles security using Spring Security and JWT. Here is the step-by-step flow:

```mermaid
sequenceDiagram
    participant User/Postman
    participant PublicController
    participant JwtFilter
    participant SecurityConfig
    participant OneController (Protected)

    Note over User/Postman, PublicController: 1. User registers/logs in
    User/Postman->>PublicController: POST /public/login {username, password}
    PublicController->>PublicController: Authenticate & Generate Token (JwtUtil)
    PublicController-->>User/Postman: Return JWT Token string

    Note over User/Postman, OneController (Protected): 2. User accesses protected API
    User/Postman->>JwtFilter: POST /url/createUrl with Header "Authorization: Bearer <JWT>"
    JwtFilter->>JwtFilter: Extract JWT & verify username/signature
    JwtFilter->>SecurityConfig: Set UsernamePasswordAuthenticationToken in SecurityContext
    SecurityConfig->>OneController (Protected): Request is authorized (authenticated)
    OneController (Protected)-->>User/Postman: Return Short URL details
```

### Critical Components

1. **User Signup & Login**:
   - `/public/create-user`: Registers a new user. The password is encrypted using BCrypt and saved in MongoDB.
   - `/public/login`: Validates the username and password against the database. If correct, it generates a JWT containing the username as the subject (`sub`) and returns it.
2. **Token Generation (`JwtUtil`)**:
   - Creates a signed JWT using a secret key (`TaK+HaV^uvCHEFsEVfypW#7g9^k*Z8$V`) with a configurable expiration time (currently 1 hour).
3. **Request Filtering (`JwtFilter`)**:
   - Every request is intercepted by this filter.
   - It looks for the `Authorization` header starting with `"Bearer "`.
   - If found, it parses the token, verifies the signature, and loads the user from the database (`UserDetailsService`).
   - If the token is valid, it puts the authenticated user details into Spring Security's `SecurityContextHolder`.

---

## 2. Troubleshooting 403 Forbidden Errors

If you receive a `403 Forbidden` from `/url/createUrl`, it means Spring Security did not find a valid authenticated session. 

To help you troubleshoot, we enabled the following:
* **Spring Security Debug Logs**: Configured in `application.yml` under `logging.level.org.springframework.security: DEBUG`. When you hit the endpoint, Spring Security will print the exact filter evaluation logic to your server console.
* **Console Trace Logs**: Added print statements inside the `JwtFilter.java` file. It will output lines like:
  ```text
  >>> JwtFilter: Request URI: /url/createUrl
  >>> JwtFilter: Auth Header: Bearer eyJ0eXAiOi...
  >>> JwtFilter: Extracted JWT: eyJ0eXAiOi...
  >>> JwtFilter: Extracted Username: bikash
  >>> JwtFilter: UserDetails loaded for username bikash
  >>> JwtFilter: Token validation result: true
  >>> JwtFilter: SecurityContextHolder set with authentication.
  ```

### Common Checklist for 403 Errors:
1. **Wrong Prefix**: Ensure the value in the Authorization header starts exactly with `Bearer ` (with a trailing space) followed by the token.
2. **Wrong Header Name**: Ensure the header key is exactly `Authorization` (not `authorization-token` or similar).
3. **Token Expiration**: JWT tokens expire. Make sure you generate a new token via `/public/login` if the previous one is expired.
4. **Missing Local User**: Ensure the username inside the token (e.g., `bikash`) actually exists in your running MongoDB instance.

---

## 3. Connecting to the React Frontend

The React frontend uses `axios` to make HTTP requests. To hook up the authentication flow:

### Step 1: Save the token on Login
When the user successfully logs in, store the returned JWT string in the browser's `localStorage` or `sessionStorage`.

```javascript
// Example Login function in React
const handleLogin = async (username, password) => {
  try {
    const response = await api.post("/public/login", {
      userName: username,
      password: password
    });
    
    const token = response.data; // This is the plain JWT text
    localStorage.setItem("token", token); // Save it locally
    
    // Redirect user or update state...
  } catch (error) {
    console.error("Login failed:", error.response?.data || error.message);
  }
};
```

### Step 2: Automatically attach the token with Axios Interceptors
Instead of adding the header to every single request manually, configure an Axios **Request Interceptor** in `frontend/src/api/axios.jsx`. This will automatically read the token from `localStorage` and inject the `Authorization: Bearer <token>` header for all requests.

Modify [axios.jsx](file:///home/ved/IdeaProjects/UrlShortene/frontend/src/api/axios.jsx) as follows:

```javascript
import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:8080"
});

// Request Interceptor to attach JWT token automatically
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers["Authorization"] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response Interceptor to handle expired tokens (401/403) globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            // Token might be invalid or expired. Clear it and redirect to login
            localStorage.removeItem("token");
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

export default api;
```

### Step 3: Making Authenticated API Calls
Now, whenever you use the `api` instance to make a request, the `Authorization` header is automatically included.

```javascript
// Example creating a shortened URL
import api from "./api/axios";

const createShortUrl = async (originalUrl, expiryHours) => {
  try {
    const response = await api.post("/url/createUrl", {
      originalUrl,
      expiryHours
    });
    console.log("Short URL response:", response.data);
    return response.data;
  } catch (error) {
    console.error("Error creating short URL:", error);
  }
};
```
