// @ts-check

import { parseUrlsAndCreateCitations } from './citationParser';

/**
 * @typedef {{
 * id?: number,
 * title: string,
 * description: string,
 * url: string,
 * photo_url: string,
 * thumb_url?: string,
 * published_date?: string,
 * category?: string,
 * content?: string
 * }} BackendArticle
 */

/**
 * @typedef {{
 * url: string,
 * title: string,
 * name: string,
 * published_date: string
 * }} Citation
 */

/**
 * @typedef {{
 * id: number,
 * comment_count: number,
 * title: string,
 * description: string,
 * url: string,
 * photo_url: string,
 * thumb_url: string,
 * published_date: string,
 * section: { id: number, name: string, alias: string },
 * content_type: string,
 * is_video_content: number,
 * site: { id: number, name: string, url: string, alias: string },
 * like_count: number,
 * region: string,
 * icon: number
 * }} FormattedNewsArticle
 */

/**
 * @typedef {{
 * role: 'bot',
 * content: string,
 * sources: FormattedNewsArticle[],
 * citations: Citation[]
 * }} BotMessage
 */

/**
 * Transform backend article to UI format
 * @param {BackendArticle} article
 * @returns {FormattedNewsArticle}
 */
const transformArticleToUI = (article) => ({
  id: article.id || 0,
  comment_count: 0,
  title: article.title,
  description: article.description,
  url: article.url,
  photo_url: article.photo_url || '',
  thumb_url: article.thumb_url || article.photo_url || '',
  published_date: article.published_date || new Date().toISOString(),
  section: {
    id: 0,
    name: article.category || 'News',
    alias: 'news'
  },
  content_type: 'article',
  is_video_content: 0,
  site: {
    id: 1,
    name: 'Manado Post',
    url: 'https://manadopost.jawapos.com',
    alias: 'manadopost'
  },
  like_count: 0,
  region: 'Manado',
  icon: 0
});

/**
 * Format tool response with article list
 * @param {BackendArticle[]} articles
 * @param {Citation[]} citations
 * @param {string} [responseText] - Optional response text from backend
 * @returns {BotMessage}
 */
export const formatArticleListResponse = (articles, citations = [], responseText = undefined) => {
  if (articles.length === 0) {
    return {
      role: 'bot',
      content: 'Maaf, tidak ada berita yang ditemukan.',
      sources: [],
      citations: []
    };
  }

  // Use backend response text if provided, otherwise generate from articles
  const textToProcess = responseText || articles.map(a => `${a.title} [${a.url}]`).join('\n');
  const { parsedText, orderedCitations } = parseUrlsAndCreateCitations(
    textToProcess,
    citations
  );

  return {
    role: 'bot',
    content: parsedText,
    sources: articles.map(transformArticleToUI),
    citations: orderedCitations
  };
};

/**
 * Format single article detail response
 * @param {BackendArticle} article
 * @param {Citation[]} citations
 * @param {string} [responseText] - Optional response text from backend
 * @returns {BotMessage}
 */
export const formatArticleDetailResponse = (article, citations = [], responseText = undefined) => {
  const textToProcess = responseText || `Berikut detail artikel yang Anda minta:\n\n**${article.title}**\n\n${article.content?.substring(0, 200)}...`;
  const { parsedText, orderedCitations } = parseUrlsAndCreateCitations(
    textToProcess,
    citations
  );

  return {
    role: 'bot',
    content: parsedText,
    sources: [],
    citations: orderedCitations
  };
};

/**
 * Format text-only response
 * @param {string} text
 * @param {Citation[]} citations
 * @returns {BotMessage}
 */
export const formatTextResponse = (text, citations = []) => {
  const { parsedText, orderedCitations } = parseUrlsAndCreateCitations(
    text,
    citations
  );

  return {
    role: 'bot',
    content: parsedText,
    sources: [],
    citations: orderedCitations
  };
};

/**
 * Parse chat history messages
 * @param {any[]} messages
 * @returns {any[]}
 */
export const parseChatHistoryMessages = (messages) => {
  return messages.map((message, index) => {
    
    if (message.role === 'assistant' && message.content) {
      
      const { parsedText, orderedCitations } = parseUrlsAndCreateCitations(
        message.content,
        message.citations || []
      );
      
      return {
        ...message,
        role: 'bot',
        content: parsedText,
        citations: orderedCitations
      };
    }
    return message;
  });
};