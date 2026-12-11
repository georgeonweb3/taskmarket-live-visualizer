// Build-time data generator for static hosting (GitHub Pages).
// Calls the same server-side aggregator as the Vercel function
// (api/data.js) for every range x chain combination and writes one JSON
// snapshot per combination into data/. The page falls back to these files
// when /api/data is not available. Run: node scripts/build-data.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import handler from "../api/data.js";

// Memoize upstream fetches across the 12 combos: the payloads differ only
// in range (time series) and chain (task-list slice). Without this, each
// combo re-fetches ~16 upstream URLs — slow and flaky through a proxy.
// Only successful JSON is cached; failures retry once after 3s and are not
// cached. The handler's getJSON only needs { ok, json() } on the response.
const fetchCache = new Map();
const rawFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const key = String(url);
  if (fetchCache.has(key)) {
    const data = fetchCache.get(key);
    return { ok: true, status: 200, json: async () => data };
  }
  let lastErr;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const r = await rawFetch(url, opts);
      if (!r.ok) throw new Error(`HTTP ${r.status} from ${url}`);
      const data = await r.json();
      fetchCache.set(key, data);
      return { ok: true, status: 200, json: async () => data };
    } catch (e) {
      lastErr = e;
      if (attempt < 2) await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw lastErr;
};

const OUT = new URL("../data/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const ranges = ["7d", "30d", "90d", "all"];
const chains = ["all", "4217", "8453"];

for (const range of ranges) {
  for (const chain of chains) {
    let done = false;
    for (let attempt = 1; attempt <= 3 && !done; attempt++) {
      const req = { url: `/api/data?range=${range}&chain=${chain}` };
      let body = null;
      let code = null;
      const res = {
        setHeader() {},
        status(c) { code = c; return this; },
        json(d) { body = d; },
      };
      await handler(req, res);
      if (code === 200 && Array.isArray(body.series) && body.series.length > 0) {
        writeFileSync(`${OUT}data-${range}-${chain}.json`, JSON.stringify(body));
        console.log(`ok data-${range}-${chain}.json asOf=${body.asOf} series=${body.series.length} feed=${body.feed.length}`);
        done = true;
      } else if (attempt < 3) {
        console.error(`RETRY ${range}/${chain} attempt ${attempt}: HTTP ${code}`);
        await new Promise((r) => setTimeout(r, 5000));
      } else {
        console.error(`FAILED ${range}/${chain}: HTTP ${code}`, JSON.stringify(body).slice(0, 300));
        process.exitCode = 1;
      }
    }
  }
}

// --- BOXABL one-shot media fetch (2026-12-11, Daily Video Posting lane) ---
// Guarded: runs once, writes Enes BOXABL sections as base64 chunks under
// data/boxabl/, then self-skips forever via DONE.txt. Never fails the build.
try {
  const { existsSync, mkdirSync, writeFileSync, readFileSync, statSync, rmSync } = await import("node:fs");
  const { execSync } = await import("node:child_process");
  if (!existsSync("data/boxabl/DONE.txt")) {
    mkdirSync("data/boxabl", { recursive: true });
    const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
    const VURL = "https://rr1---sn-vgqsrn6z.googlevideo.com/videoplayback?expire=1797005207&ei=N8sba5bhJo2xybgPreatoA0&ip=2606%3A54c1%3A1%3A9ba%3A%3A2c7%3A80&id=o-AGP4SLZjTwpuI3L0osr5MmByzSRBUGkQ2FN-FuRz8eRa&itag=136&source=youtube&requiressl=yes&xpc=EgVo2aDSNQ%3D%3D&cps=233&met=1796983607%2C&mh=hB&mm=31%2C26&mn=sn-vgqsrn6z%2Csn-2o5ua5-5u&ms=au%2Conr&mv=m&mvi=1&pl=62&rms=au%2Cau&pcm2=no&initcwndbps=4377750&bui=AZFAFb-U1hSAitgh89dIYe7_F4jzTYq9oBGHwVX6g_k0HmWMqVnSb2Tw9C_qJZzPhY1BjZkQeKXRr3Ez&spc=nfZ8ZnIyZIFy2NxyVDWnLmPdgubHc1TVTn-sH1IEivKiPmMn2FiyDvqXFiPN&vprv=1&svpuc=1&mime=video%2Fmp4&rqh=1&gir=yes&clen=82808216&dur=1060.759&lmt=1726317616667425&mt=1796983063&fvip=5&epbp=1&keepalive=yes&fexp=51565116%2C52406350&c=VISIONOS&txp=5532434&sparams=expire%2Cei%2Cip%2Cid%2Citag%2Csource%2Crequiressl%2Cxpc%2Cpcm2%2Cbui%2Cspc%2Cvprv%2Csvpuc%2Cmime%2Crqh%2Cgir%2Cclen%2Cdur%2Clmt&sig=AE0s2JYwRQIgOmacDcNQEQi5raVwXQIKEm3ZAh339vh2VqmzLDZU8CACIQDswAHRLNcxfpiDYuxLUqh4bszAmyBboMkbrdHPyqHyog%3D%3D&lsparams=cps%2Cmet%2Cmh%2Cmm%2Cmn%2Cms%2Cmv%2Cmvi%2Cpl%2Crms%2Cinitcwndbps&lsig=APaTxxMwRQIhAL8_KWJMUig2aFIiwL5l8bngsOBRCMEFs1T45vEK5XnYAiB3Gh-oLX6-EQzFXKQRVeVh3t__jGqSutEk7_jv1k6HOg%3D%3D";
    const AURL = "https://rr1---sn-vgqsrn6z.googlevideo.com/videoplayback?expire=1797005207&ei=N8sba5bhJo2xybgPreatoA0&ip=2606%3A54c1%3A1%3A9ba%3A%3A2c7%3A80&id=o-AGP4SLZjTwpuI3L0osr5MmByzSRBUGkQ2FN-FuRz8eRa&itag=140&source=youtube&requiressl=yes&xpc=EgVo2aDSNQ%3D%3D&cps=233&met=1796983607%2C&mh=hB&mm=31%2C26&mn=sn-vgqsrn6z%2Csn-2o5ua5-5u&ms=au%2Conr&mv=m&mvi=1&pl=62&rms=au%2Cau&pcm2=no&initcwndbps=4377750&bui=AZFAFb-U1hSAitgh89dIYe7_F4jzTYq9oBGHwVX6g_k0HmWMqVnSb2Tw9C_qJZzPhY1BjZkQeKXRr3Ez&spc=nfZ8ZnIyZIFy2NxyVDWnLmPdgubHc1TVTn-sH1IEivKiPmMn2FiyDvqXFiPN&vprv=1&svpuc=1&xtags=acont%3Ddubbed-auto%3Alang%3Dde-DE&mime=audio%2Fmp4&rqh=1&gir=yes&clen=17169921&dur=1060.850&lmt=1759060497992125&mt=1796983063&fvip=5&epbp=1&keepalive=yes&fexp=51565116%2C52406350&c=VISIONOS&txp=5532534&sparams=expire%2Cei%2Cip%2Cid%2Citag%2Csource%2Crequiressl%2Cxpc%2Cpcm2%2Cbui%2Cspc%2Cvprv%2Csvpuc%2Cxtags%2Cmime%2Crqh%2Cgir%2Cclen%2Cdur%2Clmt&sig=AE0s2JYwRQIgRn_0JeYBCmSdsbz79fjVbI29RE49XNOp1eD6fK5M4ZICIQDPQX2Il6_4P2KIAmJhq0avFr06ILtzKdW_pJC_PWtt2Q%3D%3D&lsparams=cps%2Cmet%2Cmh%2Cmm%2Cmn%2Cms%2Cmv%2Cmvi%2Cpl%2Crms%2Cinitcwndbps&lsig=APaTxxMwRQIhAL8_KWJMUig2aFIiwL5l8bngsOBRCMEFs1T45vEK5XnYAiB3Gh-oLX6-EQzFXKQRVeVh3t__jGqSutEk7_jv1k6HOg%3D%3D";
    const sh = (cmd) => execSync(cmd, { stdio: "inherit", timeout: 900000 });
    sh(`curl -sL --retry 5 -A "${UA}" -o /tmp/v136.mp4 "${VURL}"`);
    sh(`curl -sL --retry 5 -A "${UA}" -o /tmp/a140.m4a "${AURL}"`);
    let full = false;
    if (!existsSync("/tmp/v136.mp4") || statSync("/tmp/v136.mp4").size < 10000000) {
      sh(`pip install -q yt-dlp && yt-dlp --no-playlist --extractor-args "youtube:player_client=android_vr,tv" -f "136+140/b[height<=720]" --merge-output-format mp4 -o /tmp/full.%(ext)s "https://www.youtube.com/watch?v=8JMrfSFQdpo"`);
      full = existsSync("/tmp/full.mp4");
    }
    const cuts = [["enes-forklift",240,310],["enes-15min",445,515],["enes-unpack",580,655],["enes-casita",715,790]];
    for (const [name,t0,t1] of cuts) {
      const dur = t1 - t0;
      if (full) sh(`ffmpeg -y -ss ${t0} -i /tmp/full.mp4 -t ${dur} -c copy /tmp/${name}.mp4`);
      else sh(`ffmpeg -y -ss ${t0} -i /tmp/v136.mp4 -ss ${t0} -i /tmp/a140.m4a -t ${dur} -c copy /tmp/${name}.mp4`);
      const buf = readFileSync(`/tmp/${name}.mp4`);
      const CH = 600 * 1024;
      for (let i = 0, n = 0; i < buf.length; i += CH, n++) {
        writeFileSync(`data/boxabl/${name}.part-${String(n).padStart(2,"0")}.b64`, buf.subarray(i, i + CH).toString("base64"));
      }
      writeFileSync(`data/boxabl/${name}.size`, String(buf.length));
    }
    writeFileSync("data/boxabl/DONE.txt", new Date().toISOString());
  }
} catch (e) { console.error("BOXABL fetch skipped:", e.message); }
