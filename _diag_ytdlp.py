import socket, ssl, urllib.request, time

for host in ("www.youtube.com", "pypi.org"):
    t0 = time.time()
    try:
        socket.create_connection((host, 443), timeout=8).close()
        print("TCP 443 OK  %-18s %.1fs" % (host, time.time() - t0))
    except Exception as exc:
        print("TCP 443 FAIL %-17s %s" % (host, str(exc)[:90]))

try:
    req = urllib.request.Request("https://www.youtube.com/",
                                 headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=12) as r:
        print("HTTP GET youtube.com ->", r.status, len(r.read()), "bytes")
except Exception as exc:
    print("HTTP GET youtube.com FAILED:", str(exc)[:140])