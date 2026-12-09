export type AiCategory = 'office' | 'video' | 'image';

export const aiTraffic = {
  office: 'https://www.similarweb.com/top-websites/ai-chatbots-and-tools/',
  video: 'https://onelittleweb.com/digital-market-intelligence/ai-tools/video-generators',
  image: 'https://onelittleweb.com/digital-market-intelligence/ai-tools/image-generators',
};

export type AiTool = {
  name: string;
  url: string;
  terms: string;
  rank?: number;
  visits?: string;
  guest?: boolean;
  en: string;
  zh: string;
  es: string;
};

export const popularAi: Record<AiCategory, AiTool[]> = {
  office: [
    { name:'ChatGPT', url:'https://chatgpt.com/', terms:'https://openai.com/chatgpt/pricing/', rank:1, en:'Draft, summarize and analyze documents within free limits.', zh:'写作、摘要和文档分析，免费版设有用量限制。', es:'Redacción, resúmenes y documentos, con límites de uso.' },
    { name:'Gemini', url:'https://gemini.google.com/', terms:'https://gemini.google.com/subscriptions/', rank:2, en:'Draft, research and organize information with the free plan.', zh:'用免费方案写作、研究和整理资料。', es:'Redacción, investigación y organización con el plan gratuito.' },
    { name:'Claude', url:'https://claude.ai/', terms:'https://claude.com/pricing', rank:3, en:'Long-form writing, file analysis and reasoning with usage limits.', zh:'长文写作、文件分析和推理，免费使用有额度。', es:'Textos largos, análisis de archivos y razonamiento con cupo.' },
    { name:'DeepSeek', url:'https://chat.deepseek.com/', terms:'https://www.deepseek.com/en', rank:4, en:'Use the public chat for analysis, writing and code assistance.', zh:'公开聊天工具，适合分析、写作和代码辅助。', es:'Chat público para análisis, redacción y ayuda con código.' },
    { name:'Grok', url:'https://grok.com/', terms:'https://x.ai/grok', rank:6, en:'Search, brainstorm and draft with limited free usage.', zh:'搜索、构思与起草，免费访问有额度。', es:'Búsqueda, ideas y borradores con acceso gratuito limitado.' },
    { name:'Perplexity', url:'https://www.perplexity.ai/', terms:'https://www.perplexity.ai/pricing', rank:8, en:'Search and summarize sources, with a limited free research tier.', zh:'搜索并汇总来源，进阶研究有免费额度。', es:'Busca y resume fuentes con un nivel gratuito limitado.' },
    { name:'Microsoft Copilot', url:'https://copilot.microsoft.com/', terms:'https://www.microsoft.com/en-us/microsoft-copilot/for-individuals', rank:16, en:'Web assistant for outlining, research and everyday writing.', zh:'网页助手，适合列提纲、研究和日常写作。', es:'Asistente web para esquemas, investigación y escritura.' },
    { name:'Gamma', url:'https://gamma.app/create', terms:'https://gamma.app/pricing', rank:20, en:'Create presentations and documents with a starter credit allowance.', zh:'用初始免费额度制作演示文稿和文档。', es:'Presentaciones y documentos con una asignación inicial de créditos.' },
  ],
  video: [
    { name:'Higgsfield', url:'https://higgsfield.ai/', terms:'https://higgsfield.ai/pricing', rank:1, visits:'57.16M', en:'Limited models or free trials depend on the current offer.', zh:'免费账户开放有限模型或试用，具体以当期方案为准。', es:'Modelos limitados o pruebas según la oferta vigente.' },
    { name:'HeyGen', url:'https://app.heygen.com/', terms:'https://www.heygen.com/pricing', rank:2, visits:'13.49M', en:'Avatar and presentation video with a limited free plan.', zh:'数字人和演示视频，提供有额度的免费方案。', es:'Videos con avatares y presentaciones con un plan gratuito limitado.' },
    { name:'InVideo AI', url:'https://ai.invideo.io/', terms:'https://invideo.io/pricing/', rank:4, visits:'9.33M', en:'Script-to-video and stock media. Free export limits apply.', zh:'文稿转视频与素材编辑，免费导出设有限制。', es:'Guion a video con material de archivo y límites de exportación.' },
    { name:'Runway', url:'https://app.runwayml.com/', terms:'https://runway.com/pricing', rank:6, visits:'7.99M', en:'Select models with one-time starter credits.', zh:'指定模型提供一次性入门额度。', es:'Modelos seleccionados con créditos iniciales de una sola vez.' },
    { name:'PixVerse', url:'https://app.pixverse.ai/', terms:'https://pixverse.ai/', rank:7, visits:'7.44M', en:'Short text-to-video and image-to-video with limited credits.', zh:'文字或图片生成短片，免费额度有限。', es:'Clips desde texto o imágenes con créditos limitados.' },
    { name:'Magic Hour', url:'https://magichour.ai/products/ai-video-generator', terms:'https://magichour.ai/pricing', rank:9, visits:'6.58M', en:'Video templates and generative tools with a limited free plan.', zh:'视频模板与生成工具，提供有限的免费方案。', es:'Plantillas y generación de video con un plan gratuito limitado.' },
    { name:'Pollo AI', url:'https://pollo.ai/video', terms:'https://pollo.ai/pricing', rank:10, visits:'5.87M', en:'Multiple video models. Free access depends on the credit offer.', zh:'汇集多款视频模型，免费用量取决于当期额度。', es:'Varios modelos de video. El acceso depende de los créditos ofrecidos.' },
  ],
  image: [
    { name:'Magnific / Freepik', url:'https://www.freepik.com/ai/image-generator', terms:'https://www.freepik.com/ai/docs/freepik-subscriptions-plans', rank:1, visits:'90.90M', en:'Text-to-image and editing with limited daily credits on Freepik.', zh:'Freepik 的文字生成图片和编辑，免费版有每日额度。', es:'Generación y edición con créditos diarios limitados en Freepik.' },
    { name:'Photoroom', url:'https://www.photoroom.com/tools/ai-image-generator', terms:'https://www.photoroom.com/pricing', rank:2, visits:'24.01M', en:'Product photography and image editing. Available tools vary by tier.', zh:'商品图片与修图，免费可用的 AI 工具按方案而定。', es:'Fotos de producto y edición. Las herramientas varían según el plan.' },
    { name:'Adobe Firefly', url:'https://firefly.adobe.com/', terms:'https://www.adobe.com/products/firefly/plans.html', rank:3, visits:'23.60M', en:'Text-to-image and image editing with limited free credits.', zh:'文字生成图片及图片编辑，免费生成有额度。', es:'Generación y edición con créditos gratuitos limitados.' },
    { name:'SeaArt', url:'https://www.seaart.ai/', terms:'https://www.seaart.ai/vip', rank:4, visits:'21.68M', en:'Text-to-image with community models and limited free credits.', zh:'社区模型文字生图，免费使用有额度。', es:'Generación con modelos de la comunidad y cupos limitados.' },
    { name:'Dreamina', url:'https://dreamina.capcut.com/', terms:'https://dreamina.capcut.com/resource/dreamina-unlimited-generation-faq', rank:5, visits:'18.96M', en:'Generate and retouch images. Free access varies by region and model.', zh:'生成与修图，免费额度因地区和模型而异。', es:'Generación y retoque. El acceso gratuito varía por región y modelo.' },
    { name:'Pixlr', url:'https://pixlr.com/image-generator/', terms:'https://pixlr.com/pricing/', rank:6, visits:'16.15M', en:'Text-to-image and browser editing with limited credits.', zh:'文字生图和网页编辑，免费额度有限。', es:'Imagen desde texto y edición web con créditos limitados.' },
    { name:'Leonardo.Ai', url:'https://app.leonardo.ai/', terms:'https://leonardo.ai/pricing/', rank:8, visits:'8.67M', en:'Illustration and photo generation with a capped free allowance.', zh:'插画和照片生成，免费用量有上限。', es:'Genera ilustraciones y fotos con una cuota gratuita.' },
  ],
};

export const guestAi: Record<'video' | 'image', AiTool[]> = {
  video: [
    { name:'Flyne AI', url:'https://flyne.ai/free-text-to-video/', terms:'https://flyne.ai/free-ai-video-generator', guest:true, en:'The publisher offers 5-second text-to-video at 480p through a public free queue.', zh:'供应商开放 480p、5 秒的文字转视频，使用公共免费队列。', es:'El proveedor ofrece videos de 5 segundos en 480p desde texto, con cola pública gratuita.' },
    { name:'Free AI Video', url:'https://www.freeaivideo.app/#tool', terms:'https://www.freeaivideo.app/', guest:true, en:'Select Daily free trial. Guest generation is offered while daily slots last.', zh:'选择 Daily free trial。每日游客名额用完后需等待恢复。', es:'Elige Daily free trial. Se ofrece acceso de visitante mientras queden cupos diarios.' },
  ],
  image: [
    { name:'Dezgo', url:'https://dezgo.com/text2image', terms:'https://dezgo.com/info/faq', guest:true, en:'The publisher offers text-to-image without signup, with size and rate limits.', zh:'供应商开放免注册文字生图，对分辨率及生成频率有限制。', es:'El proveedor ofrece generación desde texto sin registro, con límites de resolución y frecuencia.' },
    { name:'Free.ai', url:'https://free.ai/image', terms:'https://free.ai/image', guest:true, en:'Select an eligible free model. The publisher offers a daily guest token allowance.', zh:'选择带免费标记的模型，供应商为游客提供每日生成额度。', es:'Elige un modelo gratuito. El proveedor ofrece un cupo diario a los visitantes.' },
    { name:'Perchance', url:'https://perchance.org/ai-text-to-image-generator', terms:'https://perchance.org/ai-text-to-image-generator', guest:true, en:'Public text-to-image editor. Availability depends on the generation queue.', zh:'公开的文字生图编辑器，可用性取决于生成队列。', es:'Editor público de texto a imagen. La disponibilidad depende de la cola.' },
  ],
};
