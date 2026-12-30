export const SIERRA_AI_VERSION = '3.0';

export interface SierraDraftState {
  body: string;
  tags: string;
  tone: string;
  topic?: string;
}

export interface SierraMemoryState {
  lastTopic?: string | null;
  lastIntent?: string | null;
  lastDraft?: SierraDraftState | null;
  lastVideoTopic?: string | null;
  preferredStyle?: 'casual' | 'punchy' | 'chill' | 'funny' | 'inspirational' | 'minimal' | null;
  turnCount?: number;
}

export interface SierraAction {
  type: 'use_draft' | 'use_tags' | 'open_circle' | 'open_live' | 'open_search' | 'settings' | 'use_poll';
  label: string;
  draftBody?: string;
  tags?: string;
  tone?: string;
  cid?: string;
  query?: string;
  pollQ?: string;
  pollO1?: string;
  pollO2?: string;
}

export interface SierraReplyResult {
  text: string;
  intent: string;
  action?: SierraAction;
  followUps: string[];
  memoryPatch: Partial<SierraMemoryState>;
}

/**
 * Safe recursive-descent arithmetic evaluator (+ - * / % parentheses).
 * Never uses eval() or Function(). Returns null for invalid/unsafe expressions.
 */
export function safeEvalMath(expr: string): number | null {
  const cleaned = String(expr || '').trim();
  if (!cleaned || cleaned.length > 80 || !/^[\d\s+\-*/().%]+$/.test(cleaned)) return null;
  const tokens: string[] = [];
  const re = /\d+(?:\.\d+)?|[+\-*/()%]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) tokens.push(m[0]);
  if (!tokens.length) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parsePrimary(): number {
    const tok = peek();
    if (tok === undefined) throw new Error('eof');
    if (tok === '+') { consume(); return parsePrimary(); }
    if (tok === '-') { consume(); return -parsePrimary(); }
    if (tok === '(') {
      consume();
      const val = parseExpr();
      if (consume() !== ')') throw new Error('paren');
      return val;
    }
    consume();
    const num = Number(tok);
    if (!Number.isFinite(num)) throw new Error('nan');
    return num;
  }

  function parseTerm(): number {
    let left = parsePrimary();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePrimary();
      if ((op === '/' || op === '%') && right === 0) throw new Error('div0');
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  }

  function parseExpr(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  try {
    const res = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(res)) return null;
    return Math.round(res * 10000) / 10000;
  } catch {
    return null;
  }
}

export function extractUnitConversion(raw: string): string | null {
  const s = String(raw || '').toLowerCase();
  const temp = s.match(/(-?\d+(?:\.\d+)?)\s*(?:°|deg(?:rees?)?\s*)?(f|fahrenheit|c|celsius)\s*(?:to|in|into)\s*(?:°|deg(?:rees?)?\s*)?(f|fahrenheit|c|celsius)/);
  if (temp) {
    const val = Number(temp[1]);
    const from = temp[2][0];
    const to = temp[3][0];
    if (from === 'f' && to === 'c') return `${val}°F is **${Math.round((((val - 32) * 5) / 9) * 10) / 10}°C**.`;
    if (from === 'c' && to === 'f') return `${val}°C is **${Math.round(((val * 9) / 5 + 32) * 10) / 10}°F**.`;
  }
  const dist = s.match(/(\d+(?:\.\d+)?)\s*(mi|mile|miles|km|kilometer|kilometers)\s*(?:to|in|into)\s*(mi|mile|miles|km|kilometer|kilometers)/);
  if (dist) {
    const val = Number(dist[1]);
    const from = dist[2].startsWith('m') ? 'mi' : 'km';
    const to = dist[3].startsWith('m') ? 'mi' : 'km';
    if (from === 'mi' && to === 'km') return `${val} miles is **${Math.round(val * 1.60934 * 100) / 100} km**.`;
    if (from === 'km' && to === 'mi') return `${val} km is **${Math.round(val * 0.621371 * 100) / 100} miles**.`;
  }
  const wt = s.match(/(\d+(?:\.\d+)?)\s*(lb|lbs|pound|pounds|kg|kilogram|kilograms)\s*(?:to|in|into)\s*(lb|lbs|pound|pounds|kg|kilogram|kilograms)/);
  if (wt) {
    const val = Number(wt[1]);
    const from = wt[2].startsWith('k') ? 'kg' : 'lb';
    const to = wt[3].startsWith('k') ? 'kg' : 'lb';
    if (from === 'lb' && to === 'kg') return `${val} lbs is **${Math.round(val * 0.453592 * 100) / 100} kg**.`;
    if (from === 'kg' && to === 'lb') return `${val} kg is **${Math.round(val * 2.20462 * 100) / 100} lbs**.`;
  }
  return null;
}

export function cleanTopicToken(raw: string): string {
  return String(raw || '').toLowerCase().replace(/^#+/, '').replace(/[^a-z0-9_-]/g, '').slice(0, 26);
}

export function refineDraftText(
  prev: SierraDraftState,
  instruction: string,
  topLearned: readonly string[],
): SierraDraftState {
  const low = String(instruction || '').toLowerCase();
  let body = prev.body;
  let tags = prev.tags;
  const tone = prev.tone || 'cafe';

  if (/shorter|concise|brief|tldr|tl;dr|punch/.test(low)) {
    const first = body.split(/(?<=[.!?])\s+/)[0] || body;
    body = first.length > 95 ? `${first.slice(0, 92).replace(/\s+\S*$/, '')}.` : first;
  } else if (/longer|expand|detail|more info/.test(low)) {
    const topic = prev.topic || topLearned[0] || 'this moment';
    body = `${body} Honestly, it’s the little details around ${topic} that make it stick — would love to hear how you approach it in your own routine.`;
  } else if (/funn(?:y|ier)|humor|joke|playful|witty/.test(low)) {
    body = `${body.replace(/[.!?]+$/, '')}. Not to be dramatic, but I think I just peaked today 😂`;
  } else if (/emoji|emojis/.test(low)) {
    body = `✨ ${body.replace(/[.!?]+$/, '')} 💚🔥`;
  } else if (/chill|calm|soft|cozy/.test(low)) {
    body = `Slowing down for a minute — ${body.charAt(0).toLowerCase() + body.slice(1)}`;
  } else if (/inspir|motivat|uplift/.test(low)) {
    body = `Small reminder today: ${body} Keep showing up — it adds up faster than you think.`;
  } else if (/reel|video script|script/.test(low)) {
    const topic = prev.topic || topLearned[0] || 'your moment';
    body = `0:00–0:03 Hook: “Here’s why ${topic} hits different today.”\n0:03–0:22 Body: Show 2–3 smooth clips of ${topic} with calm piano.\n0:22–0:30 CTA: “Drop your favorite take in the comments!”`;
  } else if (/hashtag|more tag|tags/.test(low)) {
    const merged = new Set([
      ...tags.split(/\s+/).map(cleanTopicToken).filter(Boolean),
      ...topLearned.map(cleanTopicToken).filter(Boolean),
      'sparzi',
    ]);
    tags = Array.from(merged).slice(0, 5).join(' ');
  } else {
    const topic = prev.topic || topLearned[0] || 'this';
    body = `Fresh angle on ${topic}: ${body.split(/(?<=[.!?])\s+/)[0]} What’s your honest take?`;
  }

  return { body, tags, tone, topic: prev.topic };
}

export function generateSierraReply(
  rawInput: string,
  memory: SierraMemoryState = {},
  topLearned: readonly string[] = ['sunset', 'music', 'coffee'],
): SierraReplyResult {
  const raw = String(rawInput || '').trim();
  const t = raw.toLowerCase();
  const fallbackTopic = cleanTopicToken(topLearned[0] || 'sunset') || 'sunset';
  const baseFollow = ['Write a post idea', '30s Reel script', 'Suggest #hashtags', 'Create a poll'];

  if (!raw) {
    return {
      text: 'I’m right here! Ask me to write a post, script a 30s Reel, solve math, compare two ideas, rewrite text, or find something on Sparzi.',
      intent: 'empty',
      followUps: baseFollow,
      memoryPatch: {},
    };
  }

  // Safety & PII shield
  if (/(\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b|\b\S+@\S+\.\S+\b)/.test(raw)) {
    return {
      text: 'Safety Shield: Please don’t share phone numbers, emails, or personal info. Sparzi keeps chats private and youth-safe.',
      intent: 'safety_pii',
      action: { type: 'settings', label: 'Review Safety Settings' },
      followUps: ['Safety tips', 'Privacy checklist'],
      memoryPatch: { lastIntent: 'safety_pii' },
    };
  }
  if (/(hurt myself|suicide|self.?harm|kill myself)/.test(t)) {
    return {
      text: 'You matter, and you don’t have to carry this alone. Please reach out to a trusted adult, friend, or call/text **988** (free, confidential, 24/7 crisis support).',
      intent: 'safety_crisis',
      action: { type: 'settings', label: 'Safety & Support' },
      followUps: ['Talk to someone trusted'],
      memoryPatch: { lastIntent: 'safety_crisis' },
    };
  }

  // Safe arithmetic evaluation
  const mathCandidate = raw
    .replace(/^(?:what(?:'s| is)|calculate|compute|solve|eval)\s+/i, '')
    .replace(/\?+$/, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\bx\b/gi, '*')
    .trim();
  if (/[\d]\s*[+\-*/%]\s*[\d(]/.test(mathCandidate) && /^[\d\s+\-*/().%]+$/.test(mathCandidate)) {
    const val = safeEvalMath(mathCandidate);
    if (val !== null) {
      return {
        text: `Here’s the answer:\n• ${mathCandidate} = ${val}\n\nNeed another calculation or a unit conversion?`,
        intent: 'math',
        followUps: ['Convert 72 F to C', 'Convert 5 miles to km', 'Write a post idea'],
        memoryPatch: { lastIntent: 'math' },
      };
    }
  }

  // Unit conversions
  const conv = extractUnitConversion(raw);
  if (conv) {
    return {
      text: `${conv.replace(/\*\*/g, '')}\n\nWant me to convert anything else?`,
      intent: 'conversion',
      followUps: ['Convert 10 km to miles', 'Write a post idea', 'Plan my day'],
      memoryPatch: { lastIntent: 'conversion' },
    };
  }

  // Follow-up refinement of previous draft
  if (
    memory.lastDraft &&
    /(shorter|concise|brief|longer|expand|funn(?:y|ier)|humor|playful|emoji|emojis|chill|calm|cozy|inspir|motivat|reel|script|hashtag|more tag|rewrite|another|polish|try again)/.test(t) &&
    !/(?:write|draft|create)\s+(?:a\s+)?(?:post|poll|bio|reel)/i.test(t)
  ) {
    const refined = refineDraftText(memory.lastDraft, raw, topLearned);
    const tagLine = refined.tags ? `\n#${refined.tags.split(/\s+/).filter(Boolean).join(' #')}` : '';
    return {
      text: `Got it — here’s your updated version:\n\n${refined.body}${tagLine}`,
      intent: 'refine_draft',
      action: { type: 'use_draft', label: 'Use Draft in Create Post', draftBody: refined.body, tags: refined.tags, tone: refined.tone },
      followUps: ['Make it shorter', 'Make it funnier', 'Add emojis', 'Turn into 30s Reel'],
      memoryPatch: { lastDraft: refined, lastIntent: 'refine_draft' },
    };
  }

  // A vs B comparison / decision helper
  const cmp = raw.match(/(?:should i|compare|difference between|pros and cons of)\s+([^?!.,;]{2,28})\s+(?:vs\.?|versus|or|and)\s+([^?!.,;]{2,28})/i);
  if (cmp) {
    const a = cmp[1].trim();
    const b = cmp[2].trim();
    return {
      text: `Quick breakdown of ${a} vs. ${b}:\n• ${a}: Great when you want immediate impact and a clean focused vibe.\n• ${b}: Strong choice when you want more depth, replay value, or storytelling.\n• My pick: Lead with whichever matches your mood today — and save the other as a follow-up post!`,
      intent: 'compare',
      followUps: [`Write a post about ${a}`, `Create a poll: ${a} vs ${b}`, 'Make it shorter'],
      memoryPatch: { lastTopic: cleanTopicToken(a), lastIntent: 'compare' },
    };
  }

  // Rewrite / polish / grammar helper
  const rw = raw.match(/^(?:rewrite|polish|fix grammar|improve|make nicer|summarize)\s*[:\-]\s*(.+)$/is);
  if (rw) {
    const src = rw[1].trim();
    const polished = src.charAt(0).toUpperCase() + src.slice(1).replace(/\s+/g, ' ').replace(/[.!?]*$/, '.');
    return {
      text: `Here’s a cleaner, smoother version:\n\n“${polished}”\n\nWant it shorter, warmer, or turned into a Sparzi post?`,
      intent: 'rewrite',
      action: { type: 'use_draft', label: 'Use in Create Post', draftBody: polished, tags: `${fallbackTopic} sparzi`, tone: 'cafe' },
      followUps: ['Make it shorter', 'Make it funnier', 'Add emojis', 'Suggest #hashtags'],
      memoryPatch: { lastDraft: { body: polished, tags: `${fallbackTopic} sparzi`, tone: 'cafe', topic: fallbackTopic }, lastIntent: 'rewrite' },
    };
  }

  // 30s Reel / video script generator
  if (/(reel|video idea|video script|script|tiktok|short video)/.test(t)) {
    const topicMatch = raw.match(/(?:about|on|for)\s+([a-z0-9\s]{2,28})/i);
    const topic = topicMatch ? topicMatch[1].trim() : (memory.lastTopic || fallbackTopic);
    const tok = cleanTopicToken(topic.split(/\s+/)[0]) || fallbackTopic;
    const script = `30-Second Reel Blueprint — ${topic}:\n• 0:00–0:03 Hook: Start mid-motion with a bold visual of ${topic}.\n• 0:03–0:18 Story: Cut 3 short clips showing setup, best detail & reaction.\n• 0:18–0:30 Wrap: End with “Would you try this?” + calm piano backing.`;
    const tags = Array.from(new Set([tok, 'reels', 'video', 'sparzi'])).join(' ');
    return {
      text: script,
      intent: 'video_script',
      action: { type: 'use_draft', label: 'Start Reel Caption', draftBody: `My quick ${topic} reel — what do you think?`, tags, tone: 'sunset' },
      followUps: ['Make it funny', 'Give 3 more ideas', 'Suggest #hashtags'],
      memoryPatch: { lastTopic: tok, lastVideoTopic: topic, lastDraft: { body: `My quick ${topic} reel — what do you think?`, tags, tone: 'sunset', topic: tok }, lastIntent: 'video_script' },
    };
  }

  // Poll generator
  if (/\bpoll\b/.test(t)) {
    const topicMatch = raw.match(/(?:about|on|for|:)\s*([^?!.]{2,34})/i);
    const topic = topicMatch ? topicMatch[1].trim() : fallbackTopic;
    return {
      text: `Ready-to-post Poll idea for ${topic}:\n• Question: What’s your #1 vibe for ${topic}?\n• Option 1: Keep it simple & cozy\n• Option 2: Go all-out & creative\n\nTap below to load it into Create Post!`,
      intent: 'poll',
      action: { type: 'use_poll', label: 'Load Poll in Create Post', pollQ: `What’s your #1 vibe for ${topic}?`, pollO1: 'Simple & cozy', pollO2: 'All-out creative', tags: `${cleanTopicToken(topic.split(/\s+/)[0]) || fallbackTopic} poll` },
      followUps: ['Make it funnier', 'Write a post idea', 'Suggest #hashtags'],
      memoryPatch: { lastTopic: cleanTopicToken(topic.split(/\s+/)[0]) || fallbackTopic, lastIntent: 'poll' },
    };
  }

  // Post draft / creative writing
  const draftMatch = raw.match(/(?:write|draft|create|idea for|caption for).*?(?:about|on|for)\s+([a-z0-9\s]{2,32})/i);
  if (draftMatch || /(write a post|post idea|caption|draft|brainstorm)/.test(t)) {
    const topicRaw = draftMatch ? draftMatch[1].trim() : (memory.lastTopic || fallbackTopic);
    const tok = cleanTopicToken(topicRaw.split(/\s+/)[0]) || fallbackTopic;
    const tone = tok.includes('music') ? 'music' : tok.includes('garden') ? 'nature' : 'cafe';
    const body = `Taking a second to appreciate ${topicRaw} today — honestly makes the whole day feel lighter. What’s one ${tok} moment you’d recommend?`;
    const tags = Array.from(new Set([tok, ...topLearned.slice(0, 2).map(cleanTopicToken), 'sparzi'])).filter(Boolean).slice(0, 4).join(' ');
    return {
      text: `Here’s a ready-to-share post draft for #${tok}:\n\n“${body}”\n\nAsk me to make it shorter, funnier, calmer, add emojis, or turn it into a 30s Reel!`,
      intent: 'draft_post',
      action: { type: 'use_draft', label: 'Use Draft in Create Post', draftBody: body, tags, tone },
      followUps: ['Make it shorter', 'Make it funnier', 'Add emojis', 'Turn into 30s Reel'],
      memoryPatch: { lastTopic: tok, lastDraft: { body, tags, tone, topic: tok }, lastIntent: 'draft_post' },
    };
  }

  // Hashtag helper
  if (/(tag|hashtag)/.test(t)) {
    const extra = raw.toLowerCase().match(/[a-z]{3,}/g) || [];
    const skip = new Set(['tag', 'tags', 'hashtag', 'hashtags', 'suggest', 'give', 'some', 'for', 'the', 'and', 'with', 'about', 'post']);
    const tags = Array.from(new Set([...extra.filter((w) => !skip.has(w)), ...topLearned.map(cleanTopicToken), 'sparzi'])).slice(0, 5);
    return {
      text: `Here’s a balanced hashtag pack (broad + niche):\n${tags.map((x) => `#${x}`).join(' ')}\n\nTip: 3–4 focused tags perform best in Spark Engine v1.7.`,
      intent: 'hashtags',
      action: { type: 'use_tags', label: 'Add #Tags to Post', tags: tags.join(' ') },
      followUps: ['Write a post idea', 'Create a poll', '30s Reel script'],
      memoryPatch: { lastIntent: 'hashtags' },
    };
  }

  // General advice / plan / how-to
  if (/(how do i|how to|tips for|advice|plan|routine|study|workout|checklist)/.test(t)) {
    return {
      text: `Here’s a simple 3-step game plan:\n1. Start tiny: Pick the single easiest step you can finish in 5 minutes.\n2. Stay consistent: Keep distractions muted and focus on one goal at a time.\n3. Share progress: Post a quick check-in to a Circle — community accountability boosts follow-through!\n\nTell me your exact goal and I’ll customize the steps.`,
      intent: 'plan',
      followUps: ['Write a post idea', 'Create a poll', 'Make it shorter'],
      memoryPatch: { lastIntent: 'plan' },
    };
  }

  // Greetings & identity
  if (/^(hi|hey|hello|yo|sup|good morning|good afternoon|good evening|who are you|what can you do)\b/.test(t)) {
    return {
      text: `Hey! I’m Sierra AI 3.0 — running fast right on your device. I can help you:\n• Draft posts, captions, polls & 30s Reel scripts\n• Refine writing (shorter, funnier, calmer, emojis)\n• Solve math, convert units & compare options\n• Search Sparzi posts, videos, Circles & people`,
      intent: 'greeting',
      followUps: [`Write a post about ${fallbackTopic}`, '30s Reel script', 'What is 24 * 17?', 'Suggest #hashtags'],
      memoryPatch: { lastIntent: 'greeting' },
    };
  }

  return {
    text: `Here’s how I can help with “${raw.slice(0, 60)}”:\n• Ask me to write a post, caption, poll, or 30s Reel script about it\n• Ask for pros & cons or a 3-step plan\n• Or tap below to search Sparzi for matching posts, videos & Circles!`,
    intent: 'search_fallback',
    action: { type: 'open_search', label: `Search “${raw.slice(0, 22)}”`, query: raw },
    followUps: [`Write a post about ${fallbackTopic}`, '30s Reel script', 'Suggest #hashtags'],
    memoryPatch: { lastIntent: 'search_fallback' },
  };
}
