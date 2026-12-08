// SubDL 字幕 — 映匣 (Yingxia) 外部字幕源
// API: https://api.subdl.com/api/v1/subtitles  (需在映匣里填入 SubDL API Key)
// 导入：映匣 → 设置 → 字幕 → 字幕来源 → 添加脚本地址 → 然后在来源设置里填 API Key。

const api = 'https://api.subdl.com/api/v1/subtitles';
const dl = 'https://dl.subdl.com';

function apiKey(context) {
    const value = context?.credentials?.apiKey;
    if (!value) throw new SubtitleError('authRequired', 'SubDL 需要 API Key（在字幕来源设置里填写）');
    return value;
}

function languageOf(code) {
    const s = String(code || '').toLowerCase();
    if (/^(zh|zh[-_]?hans|zh[-_]?cn|zh[-_]?s|chs|sc)$/.test(s)) return 'zh-Hans';
    if (/^(zh[-_]?hant|zh[-_]?tw|zh[-_]?hk|cht|tc)$/.test(s)) return 'zh-Hant';
    if (/^(en|eng)$/.test(s)) return 'en';
    if (/^(ja|jpn)$/.test(s)) return 'ja';
    if (/^(ko|kor)$/.test(s)) return 'ko';
    if (/^(fr|fre|fra)$/.test(s)) return 'fr';
    if (/^(de|ger|deu)$/.test(s)) return 'de';
    if (/^(es|spa)$/.test(s)) return 'es';
    if (/^(pt|por)$/.test(s)) return 'pt';
    if (/^(ru|rus)$/.test(s)) return 'ru';
    return '';
}

function formatOf(text) {
    const s = String(text || '').toLowerCase();
    if (/\bass\b/.test(s)) return 'ass';
    if (/\bssa\b/.test(s)) return 'ssa';
    if (/\bvtt\b/.test(s)) return 'vtt';
    if (/\bsrt\b/.test(s)) return 'srt';
    return undefined;
}

function failure(response, what) {
    if (response.status === 401 || response.status === 403) return new SubtitleError('authExpired', 'SubDL 没有接受这个 API Key');
    if (response.status === 429) return new SubtitleError('rateLimited', 'SubDL 请求达到上限', Number(response.headers?.['retry-after']) || undefined);
    return SubtitleError.from(response, what);
}

const subtitleSource = {
    manifest: {
        schema: 1, id: 'subdl', name: 'SubDL', version: '1', minimumHost: 1,
        domains: ['api.subdl.com', 'dl.subdl.com'],
        languages: ['zh-Hans', 'zh-Hant', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru'],
        homepage: 'https://subdl.com/panel/api',
        credentials: [
            { key: 'apiKey', title: 'SubDL API Key', secret: true, required: true, note: 'subdl.com → 账户面板 → API' },
        ],
    },

    async search(hint, context) {
        const key = apiKey(context);
        const query = {
            api_key: key,
            client: 'other',
            subs_per_page: 30,
            unpack: 1,
        };
        // 精确 ID 优先，其次文件名，最后片名
        if (hint?.imdbID) query.imdb_id = hint.imdbID;
        else if (hint?.tmdbID) query.tmdb_id = hint.tmdbID;
        else if (hint?.fileName) query.file_name = String(hint.fileName).replace(/\.[a-z0-9]+$/i, '');
        else if (hint?.title) query.film_name = hint.title;
        else return [];

        if (hint?.episode != null) {
            query.season_number = hint.season ?? 1;
            query.episode_number = hint.episode;
        }
        if (hint?.year) query.year = hint.year;

        const response = await $http.get(api, { query });
        if (!response.ok) throw failure(response, 'SubDL 搜索');
        let answer;
        try { answer = response.json(); } catch { throw new SubtitleError('failed', 'SubDL 返回的不是 JSON'); }
        if (!answer?.status) {
            if (/api.?key|unauthor|invalid/i.test(String(answer?.error || ''))) throw new SubtitleError('authExpired', 'SubDL 没有接受这个 API Key');
            if (/limit|quota|frequen/i.test(String(answer?.error || ''))) throw new SubtitleError('rateLimited', 'SubDL 请求达到上限');
            return [];
        }
        const films = Array.isArray(answer.results) ? answer.results : [];
        const film = films[0] || {};
        const list = Array.isArray(answer.subtitles) ? answer.subtitles : [];
        const wanted = languageOf((hint?.languages || [])[0]);

        const push = (out, sub, file) => {
            const url = file?.url || sub.url;
            if (!url) return;
            const full = (String(url).indexOf('http') === 0) ? url : dl + url;
            const lang = languageOf(file?.language || sub.language);
            if (wanted && lang && lang !== wanted) return;
            const name = String(file?.name || sub.name || sub.release_name || 'subtitle');
            const fmt = formatOf(file?.format || name);
            if (!fmt) return; // 跳过 zip / SUP 等映匣读不了的格式
            out.push({
                id: String(file?.file_n_id || sub.n_id || sub.url),
                title: name,
                language: lang,
                format: fmt,
                season: Number(file?.season ?? sub.season) || undefined,
                episode: Number(file?.episode ?? sub.episode) || undefined,
                hearingImpaired: !!(file?.hi ?? sub.hi),
                fileMatch: true,
                token: JSON.stringify({ url: full, name, format: fmt }),
            });
        };

        const out = [];
        for (const sub of list) {
            // 季节包展开成单集，优先给出真正能播的 srt/ass
            const files = Array.isArray(sub.unpack_files) ? sub.unpack_files : [];
            if (files.length) {
                for (const file of files) {
                    if (wanted && languageOf(file.language) && languageOf(file.language) !== wanted) continue;
                    if (hint?.episode != null && file.episode != null && Number(file.episode) !== hint.episode) continue;
                    push(out, sub, file);
                }
            } else {
                push(out, sub, null);
            }
            if (out.length >= 30) break;
        }
        return out.slice(0, 30);
    },

    async resolve(candidate, context) {
        let info = null;
        try { info = candidate?.token ? JSON.parse(candidate.token) : null; } catch { info = null; }
        const url = info?.url || candidate?.url;
        if (!url) throw new SubtitleError('downloadFailed', 'SubDL 没有给出下载地址');
        return {
            url,
            name: info?.name || 'subdl-subtitle.' + (info?.format || 'srt'),
            format: info?.format || 'srt',
            headers: { 'x-api-key': apiKey(context) },
        };
    },
};
