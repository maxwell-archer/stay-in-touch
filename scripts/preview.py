"""Preview the built page on this Mac with a pretend save store: python3 scripts/preview.py, then open the printed link.

Add ?slow, ?noload, ?failsave or ?old to see loading, load errors, save errors and a missed update.
Nothing here touches the real saved taps.
"""
import http.server, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8793
MOCK = """<script>(function(){var q=location.search,S=window.__store={},fail=/failsave/.test(q);window.__fail=function(v){fail=v};window.__writes=0;
var wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
var db={doc:function(p){var k=p.split('/')[1];var w=function(f){return wait(40).then(function(){window.__writes++;if(fail)throw{code:'unavailable'};f()})};
return{set:function(d){return w(function(){S[k]=JSON.parse(JSON.stringify(d))})},delete:function(){return w(function(){delete S[k]})}}},
collection:function(){return{get:function(){return wait(/slow/.test(q)?4000:50).then(function(){if(/noload/.test(q)&&!window.__ok)throw{code:'unavailable'};return{docs:Object.keys(S).map(function(k){return{id:k,data:function(){return S[k]}}})}})}}}};
window.claude={use:function(){return Promise.resolve(db)}};
if(/old/.test(q)){var R=Date;window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+12*864e5)}}}})()</script>"""


class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        page = open(os.path.join(ROOT, "dist", "stay-in-touch.html"), encoding="utf-8").read()
        out = ('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
               + MOCK + "</head><body>" + page).encode()
        self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Cache-Control", "no-store")
        self.end_headers(); self.wfile.write(out)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print(f"http://127.0.0.1:{PORT}/", flush=True)
    http.server.HTTPServer(("127.0.0.1", PORT), H).serve_forever()
