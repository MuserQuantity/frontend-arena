import { SITE_NAME } from '@/lib/constants'

/**
 * Content of the public /privacy and /terms pages. Both languages are kept in
 * one file so the two halves cannot drift apart unnoticed; tests assert that
 * every section and every required disclosure exists in both languages.
 *
 * The text is written against the actual implementation: lib/auth.ts (sign-in),
 * lib/db/schema.ts (what is stored), lib/harness/judge.ts (AI review) and
 * lib/turnstile.ts (bot check). Update it when those change.
 */

export type LegalBlock = { type: 'p'; text: string } | { type: 'ul'; items: string[] }

export type LegalSectionText = { heading: string; blocks: LegalBlock[] }

export type LegalSection = { zh: LegalSectionText; en: LegalSectionText }

export type LegalDoc = {
  /** Route the page is served at, e.g. '/privacy'. */
  slug: string
  title: string
  titleEn: string
  /** ISO date of the last content change, shown on the page. */
  updatedAt: string
  intro: { zh: string; en: string }
  sections: LegalSection[]
}

export const CONTACT_URL = 'https://github.com/MuserQuantity/frontend-arena/issues'

const p = (text: string): LegalBlock => ({ type: 'p', text })
const ul = (items: string[]): LegalBlock => ({ type: 'ul', items })

export const PRIVACY: LegalDoc = {
  slug: '/privacy',
  title: '隐私政策',
  titleEn: 'Privacy Policy',
  updatedAt: '2026-12-28',
  intro: {
    zh: `本政策说明 ${SITE_NAME}（frontend-arena.org）在你浏览和使用本网站时收集、存储和共享哪些信息。本网站是一个展示和比较各模型前端生成结果的评测平台；不登录即可浏览全部公开内容。`,
    en: `This policy explains what ${SITE_NAME} (frontend-arena.org) collects, stores and shares when you browse and use the site. The site is an evaluation platform that showcases and compares frontend generation results from various models; all public content can be browsed without an account.`,
  },
  sections: [
    {
      zh: {
        heading: '我们收集的信息',
        blocks: [
          p('注册账户不是浏览本站的前提。只有在你登录或提交内容时，我们才会收集以下信息：'),
          ul([
            '邮箱地址：用于发送登录验证码并作为账户标识。本站不使用密码。',
            'Google 登录（可选）：如果你选择使用 Google 登录，我们会从 Google 获取你的姓名、邮箱地址和头像，并保存授权令牌以维持账户关联。',
            '登录验证码：6 位数字验证码仅以散列（哈希）形式短期存储，5 分钟内有效，最多可尝试 3 次。',
            '会话信息：每次登录会话会记录 IP 地址和浏览器 User-Agent，用于安全与滥用防范；登录状态通过会话 Cookie 保持，有效期 7 天。生产环境中还会按 IP 记录接口调用的限流计数。',
            '你提交的内容：提示词（标题、正文、分类）、生成结果（HTML 代码、缩略图、运行时长、所用工具、effort、provider 与备注），以及新模型建议（名称、厂商、链接、备注）。',
            'API Key（可选）：如果你生成个人 API Key 用于接口提交，它以加密（AES-256-GCM）和散列形式存储；登录后你可以随时在工作台查看、复制完整密钥，轮换或撤销后旧密钥立即失效。',
            '人机验证：请求发送验证码时会加载 Cloudflare Turnstile 进行人机校验，Cloudflare 会按其自身隐私政策处理校验所需的请求数据。',
          ]),
        ],
      },
      en: {
        heading: 'Information we collect',
        blocks: [
          p('You do not need an account to browse this site. We collect the following information only when you sign in or submit content:'),
          ul([
            'Email address: used to send you a sign-in code and to identify your account. This site does not use passwords.',
            'Google sign-in (optional): if you choose to sign in with Google, we receive your name, email address and profile picture from Google, and store the authorization tokens to maintain the account link.',
            'Sign-in codes: the 6-digit verification code is stored only as a hash, is valid for 5 minutes, and allows at most 3 attempts.',
            'Session data: each sign-in session records your IP address and browser user agent for security and abuse prevention; sign-in state is kept in a session cookie valid for 7 days. In production we also keep per-IP rate-limit counters for API calls.',
            'Content you submit: prompts (title, body, category), generation results (HTML code, thumbnail, run duration, harness/agent, effort, provider and notes), and new-model suggestions (name, vendor, link, notes).',
            'API key (optional): if you generate a personal API key for API submissions, it is stored encrypted (AES-256-GCM) and hashed; after signing in you can reveal and copy the full key in your workspace at any time, and rotating or revoking it invalidates the old key immediately.',
            'Bot detection: requesting a sign-in code loads Cloudflare Turnstile, and Cloudflare processes the request data needed for the check under its own privacy policy.',
          ]),
        ],
      },
    },
    {
      zh: {
        heading: '我们如何使用这些信息',
        blocks: [
          ul([
            '验证你的登录并维护你的账户与工作台；',
            '将你的过审内容公开展示在平台公共区，并标注你的显示名称；',
            '对提交内容进行审核（自动检查、AI 审核与人工复核），防止违规或恶意内容上架；',
            '保障服务安全：限流、防止滥用与未授权访问；',
            '回应你提出的反馈或请求。',
          ]),
          p('我们不会将你的个人信息用于广告定向，本站没有任何广告、流量分析或行为追踪代码。',
          ),
        ],
      },
      en: {
        heading: 'How we use the information',
        blocks: [
          ul([
            'To sign you in and maintain your account and workspace;',
            'To display your approved submissions publicly on the platform, attributed to your display name;',
            'To review submitted content (automated checks, AI review and human review) and keep violating or malicious content off the platform;',
            'To keep the service secure: rate limiting, abuse prevention and protection against unauthorized access;',
            'To respond to feedback or requests you send us.',
          ]),
          p('We do not use your personal information for ad targeting. The site contains no advertising, analytics or behavioral tracking code.'),
        ],
      },
    },
    {
      zh: {
        heading: '哪些信息是公开的',
        blocks: [
          p('平台上的公开内容（已上架的提示词与生成结果）任何人无需登录即可查看。如果你的提交通过审核上架，该内容连同你的显示名称会公开可见。你工作台上未申请上架或未过审的提示词与结果仅自己可见。'),
        ],
      },
      en: {
        heading: 'What is public',
        blocks: [
          p('Public content on the platform (listed prompts and generation results) can be viewed by anyone without signing in. If your submission passes review and is listed, that content together with your display name becomes publicly visible. Prompts and results in your workspace that are not submitted for listing, or not approved, are visible only to you.'),
        ],
      },
    },
    {
      zh: {
        heading: '信息共享与第三方服务',
        blocks: [
          p('我们不出售、出租或以任何方式交易你的个人信息。仅在提供本服务所必需的范围内，由以下第三方处理相应数据：'),
          ul([
            'Resend：发送登录验证码邮件，处理你的邮箱地址；',
            'Google：仅当你选择 Google 登录时，用于完成登录授权；',
            'Cloudflare Turnstile：登录验证码发送前的人机校验；',
            'OpenRouter：你提交上架的内容（HTML 代码及缩略图）会发送给 OpenRouter 托管的 AI 模型进行自动审核；',
            'Railway：本网站的托管与数据库服务商，网站数据存储在其基础设施上。',
          ]),
          p('这些第三方按其各自的隐私政策处理数据。除上述情形外，我们不会主动与第三方共享你的个人信息，除非法律另有要求。',
          ),
        ],
      },
      en: {
        heading: 'Sharing and third-party services',
        blocks: [
          p('We do not sell, rent or trade your personal information. Data is processed by the following third parties only to the extent needed to provide this service:'),
          ul([
            'Resend: delivers sign-in code emails and processes your email address;',
            'Google: only when you choose Google sign-in, to complete the authorization;',
            'Cloudflare Turnstile: bot detection before a sign-in code is sent;',
            'OpenRouter: content you submit for listing (HTML code and thumbnail) is sent to AI models hosted on OpenRouter for automated review;',
            'Railway: hosting and database provider for this site, where site data is stored.',
          ]),
          p('Each third party processes data under its own privacy policy. Beyond these cases we do not actively share your personal information with third parties unless required by law.'),
        ],
      },
    },
    {
      zh: {
        heading: 'Cookie 与本地存储',
        blocks: [
          p('本站自身只使用登录所必需的会话 Cookie（有效期 7 天），并在你选择界面语言后使用一个语言偏好 Cookie（有效期 1 年，只保存 zh 或 en）。主题（浅色/深色）偏好保存在你浏览器的 localStorage 中，不会上传到服务器。本站不使用任何第三方追踪 Cookie。第三方服务（如 Google 登录流程、Cloudflare Turnstile）在其自身环节可能使用 Cookie，受其各自政策约束。',
          ),
        ],
      },
      en: {
        heading: 'Cookies and local storage',
        blocks: [
          p('The site itself uses only the session cookies essential for sign-in (valid for 7 days) and, after you choose an interface language, one language-preference cookie (valid for 1 year and storing only zh or en). Your theme preference (light/dark) is stored in your browser’s localStorage and is never uploaded to the server. We do not use any third-party tracking cookies. Third-party services (such as the Google sign-in flow or Cloudflare Turnstile) may use cookies within their own flows, governed by their own policies.'),
        ],
      },
    },
    {
      zh: {
        heading: '数据保留与删除',
        blocks: [
          p('账户数据在你的账户存续期间保留。登录验证码散列在过期（5 分钟）后即失效；登录会话有效期为 7 天。你可以随时通过下方联系方式要求我们导出或删除你的账户及相关数据；已上架的公开内容也可应你的要求下架。删除请求处理完成后，我们会回复确认。',
          ),
        ],
      },
      en: {
        heading: 'Data retention and deletion',
        blocks: [
          p('Account data is kept while your account exists. Sign-in code hashes become invalid once they expire (5 minutes); sign-in sessions are valid for 7 days. You may contact us at any time using the details below to request an export or deletion of your account and related data; listed public content can also be unlisted at your request. We confirm once a deletion request has been processed.'),
        ],
      },
    },
    {
      zh: {
        heading: '数据安全',
        blocks: [
          p('登录验证码只存散列、API Key 加密存储、全站通过 HTTPS 访问，生成结果的预览在隔离的沙箱 iframe 中运行。但没有绝对安全的系统；如你发现安全问题，请通过下方联系方式告知我们。',
          ),
        ],
      },
      en: {
        heading: 'Data security',
        blocks: [
          p('Sign-in codes are stored only as hashes, API keys are stored encrypted, the whole site is served over HTTPS, and generation-result previews run in isolated sandboxed iframes. No system is perfectly secure, however; if you discover a security issue, please let us know via the contact details below.'),
        ],
      },
    },
    {
      zh: {
        heading: '跨境传输',
        blocks: [
          p('本站托管在云端基础设施上，且上述第三方服务可能位于其他国家或地区，你的信息可能在你所在国家或地区之外被处理和存储。使用本服务即表示你理解并同意该等传输。',
          ),
        ],
      },
      en: {
        heading: 'International transfer',
        blocks: [
          p('The site is hosted on cloud infrastructure, and the third-party services listed above may be located in other countries or regions, so your information may be processed and stored outside your own country or region. By using the service you understand and agree to these transfers.'),
        ],
      },
    },
    {
      zh: {
        heading: '未成年人',
        blocks: [
          p('本服务是面向开发者的评测工具，不面向儿童。我们不会有意收集儿童的个人信息。',
          ),
        ],
      },
      en: {
        heading: 'Children',
        blocks: [
          p('This service is an evaluation tool aimed at developers and is not directed at children. We do not knowingly collect personal information from children.'),
        ],
      },
    },
    {
      zh: {
        heading: '政策更新',
        blocks: [
          p('本政策的最近更新日期标注在页面顶部。如有变更，更新后的版本会发布在本页面。',
          ),
        ],
      },
      en: {
        heading: 'Changes to this policy',
        blocks: [
          p('The date of the most recent update is shown at the top of this page. If the policy changes, the updated version will be published on this page.'),
        ],
      },
    },
    {
      zh: {
        heading: '联系我们',
        blocks: [
          p(`对本政策或你的数据有任何疑问、请求（包括导出与删除），请通过 GitHub Issues 联系我们：${CONTACT_URL}`,
          ),
        ],
      },
      en: {
        heading: 'Contact us',
        blocks: [
          p(`For any question or request about this policy or your data (including export and deletion), contact us via GitHub Issues: ${CONTACT_URL}`),
        ],
      },
    },
  ],
}

export const TERMS: LegalDoc = {
  slug: '/terms',
  title: '服务条款',
  titleEn: 'Terms of Service',
  updatedAt: '2026-12-28',
  intro: {
    zh: `欢迎使用 ${SITE_NAME}（frontend-arena.org）。本站是一个展示和比较各模型针对同一提示词单次生成的前端结果的评测平台。使用本网站即表示你同意以下条款。`,
    en: `Welcome to ${SITE_NAME} (frontend-arena.org). The site is an evaluation platform that showcases and compares one-shot frontend generation results produced by various models for the same prompts. By using the site you agree to the following terms.`,
  },
  sections: [
    {
      zh: {
        heading: '服务说明',
        blocks: [
          p('本站展示各模型基于同一提示词一次性生成的单文件 HTML 结果，供浏览者横向比较。浏览全部公开内容无需注册；登录后可以在个人工作台管理自己的提示词与结果，并申请将内容上架到平台公共区。',
          ),
        ],
      },
      en: {
        heading: 'The service',
        blocks: [
          p('The site displays single-file HTML results generated once by various models for the same prompt, so visitors can compare them side by side. Browsing all public content requires no account; once signed in you can manage your own prompts and results in a personal workspace and apply to list content on the public platform.'),
        ],
      },
    },
    {
      zh: {
        heading: '账户',
        blocks: [
          ul([
            '通过邮箱验证码或 Google 账户登录；首次登录会自动创建账户。本站不设置密码。',
            '你应对自己账户下的活动负责，并妥善保管自己的邮箱与 API Key。',
            '如发现账户被未授权使用，请通过文末联系方式告知我们。',
          ]),
        ],
      },
      en: {
        heading: 'Accounts',
        blocks: [
          ul([
            'You sign in with an email code or a Google account; the first sign-in creates your account automatically. The site has no passwords.',
            'You are responsible for activity under your account and for keeping your email access and API key safe.',
            'If you notice unauthorized use of your account, let us know via the contact details at the end of this page.',
          ]),
        ],
      },
    },
    {
      zh: {
        heading: '提交内容与授权',
        blocks: [
          ul([
            '你提交的提示词与生成结果，其权利仍归你或相应权利方所有。',
            '你应确认自己有权提交相关内容（包括遵守所用模型自身的服务条款），且内容不包含他人的个人信息或侵权材料。',
            '申请上架即表示你授予我们一项非独占、免费、全球范围的许可，允许我们在本网站上存储、托管、公开展示和传播你的过审内容（包括其缩略图与预览）。',
            '你工作台上未上架的内容仅自己可见；你可以随时申请将已上架内容下架。',
            '我们可以拒绝上架或移除任何违反本条款或适用法律的内容。',
          ]),
        ],
      },
      en: {
        heading: 'Your content and license',
        blocks: [
          ul([
            'Rights in the prompts and generation results you submit remain with you or the respective rights holders.',
            'You confirm that you are entitled to submit the content (including compliance with the terms of the model you used) and that it contains no personal information of others or infringing material.',
            'Applying for listing grants us a non-exclusive, royalty-free, worldwide license to store, host, publicly display and distribute your approved content on this site (including its thumbnails and previews).',
            'Unlisted content in your workspace is visible only to you, and you may ask for listed content to be unlisted at any time.',
            'We may decline to list, or remove, any content that violates these terms or applicable law.',
          ]),
        ],
      },
    },
    {
      zh: {
        heading: '内容审核',
        blocks: [
          p('上架申请先经过自动检查与 AI 审核（由第三方托管的模型完成），存疑或拿不准的内容转交管理员人工复核。审核结论由我们酌情作出；未通过的内容不会公开上架。',
          ),
        ],
      },
      en: {
        heading: 'Content review',
        blocks: [
          p('Listing applications go through automated checks and AI review (performed by third-party-hosted models); uncertain cases are handed to an administrator for manual review. Review decisions are made at our discretion, and rejected content is not publicly listed.'),
        ],
      },
    },
    {
      zh: {
        heading: '使用规范',
        blocks: [
          p('使用本服务时，你不得：'),
          ul([
            '提交违法、侵权、色情、暴力、仇恨、诈骗或钓鱼内容；',
            '提交含恶意脚本的内容，例如挖矿、键盘记录、强制跳转或弹窗轰炸；',
            '提交包含他人个人信息的内容；',
            '干扰或破坏本服务，绕过限流或访问控制，或超出公开 API 的用途抓取本站；',
            '冒用他人身份或冒充本网站。',
          ]),
        ],
      },
      en: {
        heading: 'Acceptable use',
        blocks: [
          p('When using the service you must not:'),
          ul([
            'Submit content that is unlawful, infringing, pornographic, violent, hateful, fraudulent or phishing;',
            'Submit content containing malicious scripts, such as miners, keyloggers, forced redirects or popup flooding;',
            'Submit content that contains personal information of others;',
            'Interfere with or disrupt the service, bypass rate limits or access controls, or scrape the site beyond the purposes of the public API;',
            'Impersonate others or misrepresent yourself as this site.',
          ]),
        ],
      },
    },
    {
      zh: {
        heading: '生成结果免责声明',
        blocks: [
          p('平台上的结果均为各模型基于同一提示词单次生成的原始输出，可能包含错误或不完整之处。预览在隔离沙箱中运行，但我们无法保证第三方生成内容的安全性或正确性。本站内容不构成任何专业建议；你在自己的环境中使用任何生成代码时，风险自负。',
          ),
        ],
      },
      en: {
        heading: 'Disclaimer about generated results',
        blocks: [
          p('Results on the platform are raw one-shot outputs produced by various models for the same prompt and may contain errors or be incomplete. Previews run in isolated sandboxes, but we cannot guarantee the safety or correctness of third-party generated content. Nothing on this site constitutes professional advice; you use any generated code in your own environment at your own risk.'),
        ],
      },
    },
    {
      zh: {
        heading: '知识产权',
        blocks: [
          p('本网站的设计、标识与编排归本站运营方所有。页面上出现的各模型名称与图标归其各自厂商所有，仅用于标识结果来源。',
          ),
        ],
      },
      en: {
        heading: 'Intellectual property',
        blocks: [
          p('The design, logo and arrangement of this site belong to its operator. Model names and icons shown on the site belong to their respective vendors and are used only to identify where results came from.'),
        ],
      },
    },
    {
      zh: {
        heading: '服务变更与终止',
        blocks: [
          p('我们可能随时调整、暂停或终止本服务的部分或全部功能。违反本条款的账户可能被暂停或停用。你可以随时停止使用本服务，并通过文末联系方式请求删除账户。',
          ),
        ],
      },
      en: {
        heading: 'Changes and termination',
        blocks: [
          p('We may modify, suspend or discontinue part or all of the service at any time. Accounts that violate these terms may be suspended or disabled. You may stop using the service at any time and request deletion of your account via the contact details below.'),
        ],
      },
    },
    {
      zh: {
        heading: '免责声明与责任限制',
        blocks: [
          p('本服务按“现状”提供，不附带任何明示或默示的保证，包括对适销性、特定用途适用性的保证。在法律允许的最大范围内，我们不对因使用或无法使用本服务而产生的间接、附带或后果性损失承担责任。',
          ),
        ],
      },
      en: {
        heading: 'Disclaimer and limitation of liability',
        blocks: [
          p('The service is provided “as is”, without any express or implied warranty, including warranties of merchantability or fitness for a particular purpose. To the maximum extent permitted by law, we are not liable for indirect, incidental or consequential damages arising from the use of, or inability to use, the service.'),
        ],
      },
    },
    {
      zh: {
        heading: '条款更新',
        blocks: [
          p('本条款的最近更新日期标注在页面顶部。如有变更，更新后的版本会发布在本页面；继续使用本服务即表示接受更新后的条款。',
          ),
        ],
      },
      en: {
        heading: 'Changes to these terms',
        blocks: [
          p('The date of the most recent update is shown at the top of this page. If the terms change, the updated version will be published on this page; continuing to use the service means you accept the updated terms.'),
        ],
      },
    },
    {
      zh: {
        heading: '联系我们',
        blocks: [
          p(`对本条款有任何疑问，请通过 GitHub Issues 联系我们：${CONTACT_URL}`,
          ),
        ],
      },
      en: {
        heading: 'Contact us',
        blocks: [
          p(`For any questions about these terms, contact us via GitHub Issues: ${CONTACT_URL}`),
        ],
      },
    },
  ],
}

export const LEGAL_DOCS: Record<string, LegalDoc> = {
  privacy: PRIVACY,
  terms: TERMS,
}

/** All visible text of one language half, flattened, for tests. */
export function legalText(doc: LegalDoc, lang: 'zh' | 'en'): string {
  const parts: string[] = [doc.intro[lang]]
  for (const section of doc.sections) {
    const text = section[lang]
    parts.push(text.heading)
    for (const block of text.blocks) {
      parts.push(block.type === 'p' ? block.text : block.items.join('\n'))
    }
  }
  return parts.join('\n')
}
