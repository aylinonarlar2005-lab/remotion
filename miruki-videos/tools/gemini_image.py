import base64, json, sys, urllib.request
# usage: genimg.py out.png "prompt" ref1.png [ref2.png ...]
out, prompt, refs = sys.argv[1], sys.argv[2], sys.argv[3:]
parts = [{"inline_data": {"mime_type": "image/png", "data": base64.b64encode(open(r, 'rb').read()).decode()}} for r in refs]
parts.append({"text": prompt})
body = {"contents": [{"parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "9:16", "imageSize": "2K"}}}
req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image:generateContent",
    data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": "dummy"})
d = json.load(urllib.request.urlopen(req, timeout=300))
for p in d["candidates"][0]["content"]["parts"]:
    if "inlineData" in p:
        open(out, 'wb').write(base64.b64decode(p["inlineData"]["data"])); print("saved", out); break
else:
    print(json.dumps(d)[:800])
