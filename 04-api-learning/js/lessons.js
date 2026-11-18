// Course content as data. Edit here to change lessons and quizzes.
// `html` is trusted static content authored in this file.
window.COURSE = {
  lessons: [
    {
      id: "what-is-an-api",
      title: "What is an API?",
      minutes: 3,
      html: `
        <p>An <strong>API</strong> (Application Programming Interface) is a set of rules that lets one piece of software talk to another, without either side needing to know how the other works inside.</p>
        <div class="card">
          <h3>The restaurant analogy</h3>
          <ul>
            <li><strong>Client</strong> = the customer who orders (your app or browser).</li>
            <li><strong>API</strong> = the waiter who carries the order and the answer.</li>
            <li><strong>Server</strong> = the kitchen that prepares the food (backend + database).</li>
          </ul>
        </div>
        <h3>Why do we need APIs?</h3>
        <ul>
          <li><strong>Reuse:</strong> do not build payments, maps or messaging yourself. Call Stripe, Google Maps or Twilio.</li>
          <li><strong>Abstraction:</strong> you use the menu, not the kitchen's internals.</li>
          <li><strong>Ecosystems:</strong> apps can be combined (weather in your calendar, flights in your dashboard).</li>
        </ul>
        <h3>The request-response cycle</h3>
        <p>The client sends an HTTP <em>request</em>. The server processes it and sends back an HTTP <em>response</em>. Web APIs are usually <strong>stateless</strong>: every request must carry everything the server needs, because the server does not remember you between calls.</p>`,
      quiz: [
        {
          q: "In the restaurant analogy, what is the API?",
          options: ["The customer", "The waiter", "The kitchen", "The menu printer"],
          answer: 1,
          explain: "The API carries requests to the kitchen (server) and brings the response back to the customer (client)."
        },
        {
          q: "What does 'stateless' mean for a web API?",
          options: [
            "The server has no database",
            "Each request contains all information needed to process it",
            "The API never returns errors",
            "Requests can only be sent once"
          ],
          answer: 1,
          explain: "The server does not keep client session state between requests, so every request is self-contained."
        }
      ]
    },
    {
      id: "speaking-http",
      title: "Speaking HTTP",
      minutes: 4,
      html: `
        <p>Most web APIs speak <strong>HTTP</strong>. A request has four parts:</p>
        <div class="anatomy">
          <code><span class="t-method">GET</span> <span class="t-base">https://api.example.com/v1</span><span class="t-path">/users</span><span class="t-query">?role=admin</span></code>
        </div>
        <ol>
          <li><strong>URL:</strong> base URL + path (the resource) + optional query parameters (filter, sort, paginate).</li>
          <li><strong>Method:</strong> the action to perform.</li>
          <li><strong>Headers:</strong> metadata such as <code>Authorization</code>, <code>Content-Type</code>, <code>Accept</code>.</li>
          <li><strong>Body:</strong> the data you send (for POST, PUT, PATCH).</li>
        </ol>
        <h3>Methods and CRUD</h3>
        <table>
          <tr><th>Method</th><th>CRUD</th><th>Meaning</th><th>Idempotent?</th></tr>
          <tr><td>GET</td><td>Read</td><td>Fetch a resource (safe)</td><td>Yes</td></tr>
          <tr><td>POST</td><td>Create</td><td>Create a new resource</td><td>No</td></tr>
          <tr><td>PUT</td><td>Replace</td><td>Replace the whole resource</td><td>Yes</td></tr>
          <tr><td>PATCH</td><td>Update</td><td>Change some fields</td><td>Not guaranteed</td></tr>
          <tr><td>DELETE</td><td>Delete</td><td>Remove a resource</td><td>Yes</td></tr>
        </table>
        <p><strong>Idempotent</strong> means: sending the same request many times leaves the server in the same state as sending it once.</p>
        <p>Try it yourself below. This sends a <strong>real</strong> request to a free practice API.</p>`,
      live: { method: "GET", path: "/posts/1", body: "" },
      quiz: [
        {
          q: "Which method applies a PARTIAL update to a resource?",
          options: ["PUT", "POST", "PATCH", "GET"],
          answer: 2,
          explain: "PATCH changes specific fields. PUT replaces the entire resource."
        },
        {
          q: "In /users?role=admin, what is '?role=admin'?",
          options: ["The path", "A header", "A query parameter", "The body"],
          answer: 2,
          explain: "Query parameters come after '?' and are used for filtering, sorting and pagination."
        },
        {
          q: "Why is DELETE considered idempotent?",
          options: [
            "It never fails",
            "Repeating it leaves the server in the same state (resource gone)",
            "It returns no body",
            "It is cached"
          ],
          answer: 1,
          explain: "Deleting user 42 twice still leaves user 42 deleted."
        }
      ]
    },
    {
      id: "status-codes",
      title: "Status codes & errors",
      minutes: 3,
      html: `
        <p>Every response starts with a three-digit <strong>status code</strong>. The first digit tells you who is responsible.</p>
        <div class="codes">
          <div class="code c2"><b>2xx</b><span>Success</span><small>200 OK, 201 Created, 204 No Content</small></div>
          <div class="code c3"><b>3xx</b><span>Redirect</span><small>301 Moved, 304 Not Modified</small></div>
          <div class="code c4"><b>4xx</b><span>Your fault</span><small>400, 401, 403, 404, 409, 422, 429</small></div>
          <div class="code c5"><b>5xx</b><span>Server's fault</span><small>500, 502, 503, 504</small></div>
        </div>
        <h3>The ones you will meet most</h3>
        <ul>
          <li><strong>400</strong> Bad Request: malformed JSON or failed validation.</li>
          <li><strong>401</strong> Unauthorized: you are not authenticated ("who are you?").</li>
          <li><strong>403</strong> Forbidden: authenticated, but not allowed ("you can't go in here").</li>
          <li><strong>404</strong> Not Found: no such resource or endpoint.</li>
          <li><strong>429</strong> Too Many Requests: rate limit hit. Wait (see <code>Retry-After</code>) and retry slowly.</li>
          <li><strong>500</strong> Internal Server Error: the server crashed. Not your fault, but worth reporting.</li>
        </ul>
        <p>Experiment: ask for a post that does not exist and watch the status turn red.</p>`,
      live: { method: "GET", path: "/posts/9999", body: "" },
      quiz: [
        {
          q: "A POST request successfully creates a new user. Which status code fits best?",
          options: ["200 OK", "201 Created", "204 No Content", "202 Accepted"],
          answer: 1,
          explain: "201 Created is the standard answer for a successful resource creation."
        },
        {
          q: "What is the difference between 401 and 403?",
          options: [
            "No difference",
            "401: not authenticated. 403: authenticated but lacking permission",
            "401: server error. 403: client error",
            "401: not found. 403: moved"
          ],
          answer: 1,
          explain: "401 = missing/invalid credentials. 403 = we know who you are, but you may not do this."
        },
        {
          q: "You receive 503. Whose problem is it most likely?",
          options: ["Yours: bad request", "The server's / provider's", "Your browser cache", "Your API key"],
          answer: 1,
          explain: "5xx codes signal problems on the provider side. Retrying with backoff is a reasonable reaction."
        }
      ]
    },
    {
      id: "json",
      title: "JSON: the language of APIs",
      minutes: 3,
      html: `
        <p><strong>JSON</strong> (JavaScript Object Notation) is the universal data format of modern web APIs: lightweight, human-readable and supported by every language.</p>
<pre><code>{
  "user_id": 1042,
  "username": "alex_dev",
  "is_active": true,
  "roles": ["admin", "editor"],
  "profile": {
    "email": "alex@example.com",
    "last_login": null
  }
}</code></pre>
        <h3>The six JSON types</h3>
        <ul>
          <li><strong>String</strong> <code>"text"</code>, <strong>Number</strong> <code>42</code>, <strong>Boolean</strong> <code>true</code>, <strong>Null</strong> <code>null</code></li>
          <li><strong>Object</strong> <code>{ "key": value }</code>, <strong>Array</strong> <code>[ 1, 2, 3 ]</code></li>
        </ul>
        <h3>Rules that trip beginners</h3>
        <ul>
          <li>Keys must use <strong>double quotes</strong>. Single quotes are invalid.</li>
          <li>No trailing commas, no comments.</li>
          <li>Send <code>Content-Type: application/json</code> when your body is JSON.</li>
        </ul>
        <p>Below, <code>/users/1</code> returns a nested object. Click Send and find the city inside <code>address</code>.</p>`,
      live: { method: "GET", path: "/users/1", body: "" },
      quiz: [
        {
          q: "Which of these is valid JSON?",
          options: [
            "{ name: 'Ana' }",
            "{ \"name\": \"Ana\", }",
            "{ \"name\": \"Ana\" }",
            "{ \"name\": \"Ana\" // comment }"
          ],
          answer: 2,
          explain: "JSON needs double-quoted keys and strings, no trailing commas and no comments."
        },
        {
          q: "Which header tells the server that your request body is JSON?",
          options: ["Accept: json", "Content-Type: application/json", "Authorization: json", "X-Format: json"],
          answer: 1,
          explain: "Content-Type describes the body you send. Accept describes what you want back."
        }
      ]
    },
    {
      id: "rest-design",
      title: "Designing clean REST APIs",
      minutes: 3,
      html: `
        <h3>Naming</h3>
        <ul>
          <li>Use <strong>nouns</strong>, the method is the verb: <code>GET /orders/123</code>, not <code>GET /getOrderById?id=123</code>.</li>
          <li>Use <strong>plural</strong> nouns: <code>/users</code>, <code>/products</code>.</li>
          <li><strong>kebab-case</strong> for multi-word paths: <code>/shipping-addresses</code>.</li>
          <li>Nest to show hierarchy, max two levels: <code>/users/42/orders</code>.</li>
        </ul>
        <h3>Pagination, filtering, sorting</h3>
        <p>Never return 100,000 records at once.</p>
        <ul>
          <li><strong>Offset:</strong> <code>?limit=20&amp;offset=40</code>. Simple, slows down on huge data.</li>
          <li><strong>Cursor:</strong> <code>?limit=20&amp;cursor=abc</code>. Fast, ideal for infinite feeds.</li>
          <li><strong>Filter/sort:</strong> <code>?category=electronics&amp;sort=-price</code> (<code>-</code> = descending).</li>
        </ul>
        <h3>Versioning</h3>
        <p>Add the version to the path (<code>/v1/users</code>) so breaking changes do not break existing clients.</p>
        <h3>Modern practice: idempotency keys</h3>
        <p>POST is not idempotent, so a retry after a network timeout could charge a customer twice. Payment APIs such as Stripe let you send an <code>Idempotency-Key</code> header: the server remembers the key and returns the original result instead of repeating the action.</p>
        <h3>Documenting: OpenAPI</h3>
        <p>The <strong>OpenAPI Specification</strong> describes an API in YAML/JSON. Tools turn it into interactive docs (Swagger UI, Redoc) and client SDKs.</p>
        <p>Try a filter: this request returns only the posts of user 1.</p>`,
      live: { method: "GET", path: "/posts?userId=1", body: "" },
      quiz: [
        {
          q: "Which endpoint follows REST naming best practice?",
          options: ["GET /getUsers", "GET /user/list", "GET /users", "POST /deleteUser/42"],
          answer: 2,
          explain: "Plural nouns, no verbs in the path. The HTTP method already says what to do."
        },
        {
          q: "Why would an API accept an Idempotency-Key header on POST?",
          options: [
            "To make requests faster",
            "So a retried request does not create duplicates",
            "To authenticate the user",
            "To compress the body"
          ],
          answer: 1,
          explain: "The server recognizes the key and returns the first result, so retries are safe."
        }
      ]
    },
    {
      id: "auth-and-keys",
      title: "Authentication & keeping keys safe",
      minutes: 4,
      html: `
        <p><strong>Authentication</strong> = who are you? <strong>Authorization</strong> = what are you allowed to do?</p>
        <table>
          <tr><th>Method</th><th>How it looks</th><th>Best for</th></tr>
          <tr><td>API key</td><td><code>X-API-Key: abc123</code></td><td>Server-to-server, simple public data</td></tr>
          <tr><td>Basic auth</td><td><code>Authorization: Basic base64(user:pass)</code></td><td>Simple internal tools, HTTPS only</td></tr>
          <tr><td>Bearer token / JWT</td><td><code>Authorization: Bearer &lt;token&gt;</code></td><td>Logged-in users, stateless sessions</td></tr>
          <tr><td>OAuth 2.0</td><td>Access + refresh tokens</td><td>"Sign in with Google/GitHub", third-party access</td></tr>
        </table>
        <p>A <strong>JWT</strong> has three Base64URL parts: <code>header.payload.signature</code>. It carries claims such as the user and an expiry (<code>exp</code>). Anyone can <em>read</em> the payload, so never put secrets in it.</p>
        <div class="card warn">
          <h3>Golden rules for secrets</h3>
          <ul>
            <li>An API key is a <strong>password</strong>. Anyone with it can spend your quota (or money).</li>
            <li>Put keys in a <code>.env</code> file and add <code>.env</code> to <code>.gitignore</code>. Commit only a <code>.env.example</code> with empty values.</li>
            <li><strong>Never</strong> put a secret key in frontend code (HTML/JS): every visitor can read it in the browser. Call the API from a backend and keep the key there.</li>
            <li>If a key leaks, <strong>revoke and rotate</strong> it immediately. Deleting the commit is not enough, git history remembers.</li>
            <li>Prefer free tiers and set spending limits so a mistake cannot cost money.</li>
            <li>Respect <strong>rate limits</strong> (<code>X-RateLimit-Remaining</code>, <code>Retry-After</code>).</li>
          </ul>
        </div>`,
      quiz: [
        {
          q: "Where should a secret API key live in a web project?",
          options: [
            "In the frontend JavaScript",
            "In a committed config file",
            "In a .env file on the server, excluded from git",
            "In the page URL"
          ],
          answer: 2,
          explain: "Secrets belong server-side in an ignored .env file. Frontend code is readable by every visitor."
        },
        {
          q: "You accidentally pushed an API key to GitHub. What is the right first step?",
          options: [
            "Delete the file and hope nobody saw it",
            "Revoke / rotate the key at the provider",
            "Make the repo private only",
            "Rename the variable"
          ],
          answer: 1,
          explain: "Once pushed, assume the key is compromised. Rotate it first, then clean up."
        },
        {
          q: "Which statement about JWTs is true?",
          options: [
            "The payload is encrypted by default",
            "Anyone can read the payload, the signature only prevents tampering",
            "They never expire",
            "They replace HTTPS"
          ],
          answer: 1,
          explain: "A standard JWT is signed, not encrypted. Do not store secrets in it."
        }
      ]
    },
    {
      id: "in-practice",
      title: "Calling APIs in practice",
      minutes: 3,
      html: `
        <p>The same request can be made with many tools. Here is <code>GET /posts/1</code> three ways:</p>
        <h3>curl (terminal)</h3>
<pre><code>curl -i https://jsonplaceholder.typicode.com/posts/1</code></pre>
        <h3>fetch (JavaScript)</h3>
<pre><code>const res = await fetch("https://jsonplaceholder.typicode.com/posts/1");
if (!res.ok) throw new Error("HTTP " + res.status);
const data = await res.json();
console.log(data.title);</code></pre>
        <h3>Python (requests)</h3>
<pre><code>import requests
r = requests.get("https://jsonplaceholder.typicode.com/posts/1", timeout=10)
r.raise_for_status()
print(r.json()["title"])</code></pre>
        <p>GUI clients such as <strong>Postman</strong>, <strong>Insomnia</strong> or <strong>Bruno</strong> let you build, save and share requests without code.</p>
        <h3>Sending data (POST with JSON)</h3>
<pre><code>curl -X POST https://jsonplaceholder.typicode.com/posts \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Hello","body":"My first post","userId":1}'</code></pre>
        <h3>Debugging checklist</h3>
        <ol>
          <li>Check the <strong>status code</strong> first.</li>
          <li>Read the <strong>error body</strong>, it usually says what is wrong.</li>
          <li>Verify URL, method, headers (<code>Content-Type</code>, <code>Authorization</code>) and valid JSON.</li>
          <li>On 429/503: <strong>retry with exponential backoff</strong> (1s, 2s, 4s, 8s + random jitter).</li>
          <li>In the browser, a blocked call is often <strong>CORS</strong>: the server did not allow your origin. Check the console.</li>
        </ol>
        <p>Now send a POST. The practice API answers 201 but does not really save anything.</p>`,
      live: {
        method: "POST",
        path: "/posts",
        body: "{\n  \"title\": \"Hello API\",\n  \"body\": \"My first post\",\n  \"userId\": 1\n}"
      },
      quiz: [
        {
          q: "A fetch() call to a 404 URL: does the promise reject?",
          options: [
            "Yes, always",
            "No, you must check res.ok / res.status yourself",
            "Only for GET",
            "Only on slow networks"
          ],
          answer: 1,
          explain: "fetch only rejects on network failures. HTTP errors like 404 resolve normally, so check res.ok."
        },
        {
          q: "Retries after a 429 should be...",
          options: [
            "Immediate and repeated",
            "Spaced out with exponential backoff",
            "Skipped, 429 is permanent",
            "Sent with a new API key"
          ],
          answer: 1,
          explain: "Backoff (plus jitter) avoids hammering a server that asked you to slow down."
        }
      ]
    },
    {
      id: "beyond-rest-and-ai",
      title: "Beyond REST & APIs for AI",
      minutes: 4,
      html: `
        <h3>Choosing a style</h3>
        <table>
          <tr><th>Style</th><th>Use it when...</th></tr>
          <tr><td><strong>REST</strong></td><td>Standard web/mobile apps and public APIs</td></tr>
          <tr><td><strong>GraphQL</strong></td><td>Clients need exactly the fields they ask for (no over/under-fetching)</td></tr>
          <tr><td><strong>gRPC</strong></td><td>Fast internal microservice calls (binary, HTTP/2)</td></tr>
          <tr><td><strong>WebSockets</strong></td><td>Real-time two-way data: chat, live scores</td></tr>
          <tr><td><strong>Webhooks</strong></td><td>The server calls <em>you</em> when something happens (payment succeeded)</td></tr>
        </table>
        <h3>APIs and AI models</h3>
        <p>Large language models (LLMs) are also used through APIs. You send a JSON request with your messages and get JSON back. The request needs an API key, so it must be sent from a <strong>server</strong>, never from public frontend code.</p>
<pre><code>POST /v1/messages
{
  "model": "&lt;model-id&gt;",
  "max_tokens": 200,
  "messages": [{ "role": "user", "content": "Explain APIs in one sentence." }]
}</code></pre>
        <ul>
          <li><strong>Tokens:</strong> text is split into tokens. Pricing and limits are counted in tokens.</li>
          <li><strong>Streaming:</strong> the answer can arrive piece by piece instead of all at once.</li>
          <li><strong>Rate limits:</strong> the same 429 and backoff rules apply.</li>
        </ul>
        <h3>Tool use (function calling)</h3>
        <p>An LLM cannot call your API itself. Instead:</p>
        <ol>
          <li>You describe your tools (name, purpose, JSON parameters) in the request.</li>
          <li>The model replies "please call <code>get_weather</code> with <code>{"city":"Munich"}</code>".</li>
          <li><strong>Your code</strong> makes the real API call.</li>
          <li>You send the result back and the model writes the final answer.</li>
        </ol>
        <h3>MCP (Model Context Protocol)</h3>
        <p><strong>MCP</strong> is an open standard (JSON-RPC based) for connecting AI apps to tools and data. Without it, every app writes custom glue for every tool. With it, a tool provider builds one MCP server and any MCP-capable AI app can use it. It sits on top of tool use and can also expose resources and prompts.</p>`,
      quiz: [
        {
          q: "Which style fits 'notify me when a payment succeeds'?",
          options: ["Polling a REST endpoint every second", "Webhook", "SOAP", "gRPC"],
          answer: 1,
          explain: "A webhook lets the provider push an HTTP call to your URL when the event happens."
        },
        {
          q: "In LLM tool use, who actually executes the API call?",
          options: [
            "The model itself",
            "Your application code",
            "The user's browser automatically",
            "The tokenizer"
          ],
          answer: 1,
          explain: "The model only requests a tool call. Your code runs it and returns the result."
        },
        {
          q: "What problem does MCP mainly solve?",
          options: [
            "Making models faster",
            "A standard way to connect many AI apps to many tools",
            "Replacing HTTP",
            "Storing API keys"
          ],
          answer: 1,
          explain: "MCP standardizes the connection so tools are built once and reused by any compatible AI app."
        }
      ]
    }
  ],

  finalQuiz: [
    { q: "What is the main job of an API?", options: ["Store data", "Let software communicate through defined rules", "Render web pages", "Encrypt passwords"], answer: 1, explain: "An API defines how applications request and exchange data and functionality." },
    { q: "Which method creates a new resource?", options: ["GET", "POST", "DELETE", "HEAD"], answer: 1, explain: "POST creates; success is usually 201 Created." },
    { q: "Which status code range means 'the client made a mistake'?", options: ["2xx", "3xx", "4xx", "5xx"], answer: 2, explain: "4xx = client errors, 5xx = server errors." },
    { q: "What does 429 mean?", options: ["Not found", "Too many requests (rate limit)", "Server crashed", "Unauthorized"], answer: 1, explain: "Slow down and retry later, ideally with exponential backoff." },
    { q: "Which format do most REST APIs use for data?", options: ["JSON", "PDF", "CSV only", "Binary images"], answer: 0, explain: "JSON is the de-facto standard." },
    { q: "Why must secret API keys stay out of frontend JavaScript?", options: ["They make the page slow", "Every visitor can read them", "Browsers block them", "They expire instantly"], answer: 1, explain: "Anything shipped to the browser is public. Use a backend and a .env file." },
    { q: "Which URL is best REST design?", options: ["/getAllOrders", "/orders", "/order/list/all", "/Orders/Get"], answer: 1, explain: "Plural noun, no verb." },
    { q: "What does GraphQL mainly fix compared with REST?", options: ["Authentication", "Over-fetching and under-fetching", "Slow DNS", "HTTPS"], answer: 1, explain: "The client requests exactly the fields it needs in one call." },
    { q: "In LLM tool use, what does the model return when it wants data?", options: ["The data itself", "A request describing which tool to call and with which arguments", "A webhook", "A new API key"], answer: 1, explain: "Your code executes the tool and sends the result back." },
    { q: "A key was committed to a public repo. What do you do first?", options: ["Delete the commit only", "Revoke and rotate the key", "Ignore it", "Add it to the README"], answer: 1, explain: "Assume it is compromised. Rotate first." }
  ],

  takeaways: [
    "An API lets software talk to software: request in, response out.",
    "Know the verbs (GET, POST, PUT, PATCH, DELETE) and the status code families (2xx, 4xx, 5xx).",
    "JSON is the common data format. Send Content-Type: application/json.",
    "Design with plural nouns, pagination and versioning. Use idempotency keys for safe retries.",
    "Secrets live in .env on the server, never in frontend code or git.",
    "On 429/503, retry with exponential backoff.",
    "LLMs are used via APIs. Tool use lets a model request calls that your code executes; MCP standardizes that connection."
  ]
};
