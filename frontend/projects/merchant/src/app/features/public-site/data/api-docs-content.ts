// Public API documentation is deliberately limited to the credential-free status endpoint.
export const API_BASE = 'https://payrail-api-lmyf.onrender.com';
export const HEALTH_URL = API_BASE + '/health';
export const SWAGGER_URL = API_BASE + '/swagger-ui/index.html';
export const OPENAPI_URL = API_BASE + '/v3/api-docs';
export const DOC_SECTIONS = [
  {path:'/api-docs',id:'overview',label:'Overview',icon:'home'},
  {path:'/api-docs/understanding',id:'understanding',label:'Understanding the API',icon:'integration_instructions'},
  {path:'/api-docs/first-request',id:'first-request',label:'Make your first request',icon:'code'},
  {path:'/api-docs/faq',id:'faq',label:'FAQ & troubleshooting',icon:'help'},
  {path:'/api-docs/swagger',id:'swagger',label:'Swagger & OpenAPI',icon:'description'},
] as const;
export type DocSection = typeof DOC_SECTIONS[number]['id'];
export const LANGUAGES = [
  {id:'java',label:'Java',runtime:'Java 21 · standard library',filename:'PayRailHealth.java',code:`import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public class PayRailHealth {
    public static void main(String[] args) throws Exception {
        var client = HttpClient.newHttpClient();
        var request = HttpRequest.newBuilder()
            .uri(URI.create("${HEALTH_URL}"))
            .timeout(Duration.ofSeconds(60))
            .header("Accept", "application/json")
            .GET()
            .build();

        var response = client.send(
            request, HttpResponse.BodyHandlers.ofString());
        System.out.println("HTTP " + response.statusCode());
        System.out.println(response.body());
    }
}`},
  {id:'csharp',label:'C#',runtime:'.NET 8+ · HttpClient',filename:'Program.cs',code:`using System;
using System.Net.Http;
using System.Threading.Tasks;

using var client = new HttpClient
{
    Timeout = TimeSpan.FromSeconds(60)
};
client.DefaultRequestHeaders.Accept.ParseAdd("application/json");

using var response = await client.GetAsync(
    "${HEALTH_URL}");

Console.WriteLine($"HTTP {(int)response.StatusCode}");
Console.WriteLine(await response.Content.ReadAsStringAsync());`},
  {id:'python',label:'Python',runtime:'Python 3 · standard library',filename:'payrail_health.py',code:`from urllib.request import Request, urlopen
from urllib.error import HTTPError

url = "${HEALTH_URL}"
request = Request(url, headers={"Accept": "application/json"})

try:
    with urlopen(request, timeout=60) as response:
        print("HTTP", response.status)
        print(response.read().decode("utf-8"))
except HTTPError as response:
    print("HTTP", response.code)
    print(response.read().decode("utf-8"))`},
  {id:'javascript',label:'JavaScript',runtime:'Node.js 18+ · native fetch',filename:'payrail-health.mjs',code:`const response = await fetch(
  "${HEALTH_URL}",
  {
    method: "GET",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(60_000)
  }
);

console.log("HTTP", response.status);
console.log(await response.text());`},
] as const;
export type LanguageId = typeof LANGUAGES[number]['id'];
export const PUBLIC_RESPONSES = [
  {status:'200 OK',meaning:'Service is reachable and the database connectivity check succeeded.',body:'{\n  "status": "UP"\n}'},
  {status:'503 Service Unavailable',meaning:'The service could not complete its database connectivity check.',body:'{\n  "status": "DOWN"\n}'}
] as const;
export const TROUBLESHOOTING = [
  {code:'400',title:'Bad request',detail:'The server rejected the request format or input. The public health request has no body.'},
  {code:'401',title:'Unauthorized',detail:'Authentication was rejected on a protected resource. No credentials are needed for the public health endpoint.'},
  {code:'403',title:'Forbidden',detail:'The requested operation is not available to the caller. Do not attempt to bypass workspace access restrictions.'},
  {code:'404',title:'Not found',detail:'Confirm the host and path. The public status endpoint is /health, not /api/v1/health.'},
  {code:'500',title:'Internal server error',detail:'The server encountered an unexpected condition. Keep the timestamp and redacted request ID, if present.'},
  {code:'503',title:'Service unavailable',detail:'The health check reports DOWN or the hosting service is temporarily unavailable. Wait briefly and try again.'},
] as const;
export const API_FAQ = [
  {q:'Do I need an account or API key for my first request?',a:'No. GET /health is public and accepts no credentials or request body.'},
  {q:'Does an UP response mean I can move money?',a:'No. UP means the service and its database connectivity check are available. PayRail is an educational sandbox and does not process real money.'},
  {q:'Why do I receive HTML instead of JSON?',a:'A hosting startup page, frontend page or error proxy may return HTML. Check that the request targets the API host and exact /health path, then retry.'},
  {q:'Why might a request time out?',a:'The hosted sandbox may need time to start after being idle. The examples use a 60-second timeout; wait and retry once if the service is unavailable.'},
  {q:'Why does browser JavaScript sometimes fail when Node.js works?',a:'Browsers enforce cross-origin response policies. The JavaScript example is intended for Node.js; the built-in status check uses a same-origin route. Do not disable browser security.'},
  {q:'Can Swagger show every protected operation?',a:'The public Swagger reference intentionally shows the credential-free health endpoint. Protected workspace operations remain separate from public documentation.'},
  {q:'What data can I share in a bug report?',a:'Share the status code, timestamp and a redacted request ID if available. Never include tokens, keys, passwords, personal information or financial details.'},
] as const;
