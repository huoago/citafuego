import type { SiteTranslation } from './site-language';

export const supportCopy = {
  title: { es: 'Ayuda y contacto', en: 'Help and contact', pt: 'Ajuda e contato', zh: '帮助与联系' },
  feedback: { es: 'Dejar un mensaje', en: 'Leave feedback', pt: 'Enviar uma mensagem', zh: '留言反馈' },
  contact: { es: 'Contacto', en: 'Contact', pt: 'Contato', zh: '联系方式' },
  help: { es: 'Centro de ayuda', en: 'Help center', pt: 'Central de ajuda', zh: '帮助中心' },
  safety: { es: 'Seguridad', en: 'Safety', pt: 'Segurança', zh: '安全中心' },
  name: { es: 'Nombre (opcional)', en: 'Name (optional)', pt: 'Nome (opcional)', zh: '姓名（选填）' },
  email: { es: 'Tu correo electrónico', en: 'Your email address', pt: 'Seu e-mail', zh: '你的电子邮箱' },
  subject: { es: 'Asunto', en: 'Subject', pt: 'Assunto', zh: '主题' },
  message: { es: 'Mensaje', en: 'Message', pt: 'Mensagem', zh: '留言内容' },
  send: { es: 'Enviar mensaje', en: 'Send message', pt: 'Enviar mensagem', zh: '提交留言' },
  sending: { es: 'Enviando…', en: 'Sending…', pt: 'Enviando…', zh: '正在提交…' },
  hint: { es: 'Describe tu sugerencia o el problema. Usaremos tu correo para responder.', en: 'Tell us what you suggest or what went wrong. We’ll use your email to reply.', pt: 'Conte sua sugestão ou o que aconteceu. Usaremos seu e-mail para responder.', zh: '说明你的建议或遇到的问题。我们会通过你填写的邮箱回复。' },
  sent: { es: 'Tu mensaje llegó al equipo de CitaFuego.', en: 'Your message reached the CitaFuego team.', pt: 'Sua mensagem chegou à equipe do CitaFuego.', zh: '你的留言已送达 CitaFuego 团队。' },
  again: { es: 'Escribir otro mensaje', en: 'Write another message', pt: 'Escrever outra mensagem', zh: '再写一条留言' },
  invalid: { es: 'Revisa el correo, el asunto y el mensaje.', en: 'Check your email, subject, and message.', pt: 'Confira o e-mail, o assunto e a mensagem.', zh: '请检查邮箱、主题和留言内容。' },
  limited: { es: 'Se alcanzó el límite de mensajes. Inténtalo en unos minutos.', en: 'The message limit was reached. Try again in a few minutes.', pt: 'O limite de mensagens foi atingido. Tente novamente em alguns minutos.', zh: '提交次数已达上限。请几分钟后重试。' },
  unavailable: { es: 'No se pudo enviar el mensaje. Inténtalo de nuevo.', en: 'The message could not be sent. Please try again.', pt: 'Não foi possível enviar a mensagem. Tente novamente.', zh: '留言提交失败，请重试。' },
} satisfies Record<string, SiteTranslation>;
