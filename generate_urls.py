import urllib.request
import json
import random

search_url = "https://archive.org/advancedsearch.php?q=collection:(freemusicarchive)&fl[]=identifier&sort[]=downloads+desc&rows=30&page=1&output=json"

req = urllib.request.Request(search_url)
mp3s = []

try:
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode())
        docs = data.get("response", {}).get("docs", [])
        
        for doc in docs:
            if len(mp3s) >= 100:
                break
            identifier = doc["identifier"]
            meta_url = f"https://archive.org/metadata/{identifier}"
            try:
                with urllib.request.urlopen(urllib.request.Request(meta_url)) as m_res:
                    meta_data = json.loads(m_res.read().decode())
                    for f in meta_data.get("files", []):
                        if f.get("name", "").endswith(".mp3"):
                            mp3_url = f"https://archive.org/download/{identifier}/{f['name'].strip('/')}"
                            mp3s.append(mp3_url)
                            if len(mp3s) >= 120:
                                break
            except Exception as e:
                pass

    with open("d:\\Story_AI\\java_array.txt", "w", encoding="utf-8") as f:
        f.write("String[] backgroundTracks = {\n")
        f.write(",\n".join([f'    "{m}"' for m in mp3s]))
        f.write("\n};\n")
except Exception as e:
    with open("d:\\Story_AI\\java_array.txt", "w", encoding="utf-8") as f:
        f.write(str(e))
