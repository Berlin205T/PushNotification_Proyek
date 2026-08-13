// @ts-check
import database from '@react-native-firebase/database';
import axios from 'axios';
import Config from 'react-native-config';
import EncryptedStorage from 'react-native-encrypted-storage';
import {
  formatArticleDetailResponse,
  formatArticleListResponse,
  formatTextResponse,
  parseChatHistoryMessages
} from '../utils/responseFormatter';

// =================================== LOAD SESSION ===================================
export const loadSession = async () => {
  try {
    const detail = await EncryptedStorage.getItem('detail');
    if (detail !== null) {
      return JSON.parse(detail);
    }
    return null;
  } catch (error) {
    console.log(error);
    return null;
  }
};
// =================================== GPT ===================================
export const getChatAiConfig = async () => {
  try {
    const snapshot = await database().ref('/chatAi').once('value');
    if (snapshot.exists()) {
      const data = snapshot.val();
      return {
        content: data.content || '',
        model: data.model || 'gpt-4o-mini', // fallback model
      };
    }
    return {
      content:
        'balas setiap pesan dengan bahasa indonesia, Berikan jawaban singkat, ringkas, dan padat, tidak lebih dari 2-3 kalimat. chat ini juga hanya terbatas 20 pertanyaan dari user.',
      model: 'gpt-4o-mini',
    };
  } catch (error) {
    console.error('Error fetching chatAi config:', error);
    return {
      content: 'Default prompt jika terjadi error',
      model: 'gpt-4o-mini',
    };
  }
};

const openAI = axios.create({
  baseURL: 'https://api.openai.com/v1',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${Config.OPENAI_API}`,
  },
});

let chatCounter = 0;

/** @param {string} userPrompt */
export const generateText = async userPrompt => {
  try {
    if (chatCounter >= 10) {
      return {
        text: 'Percakapan anda telah mencapai batas. Silahkan memulai ulang sesi chatnya',
        sources: [],
      };
    }
    const { content, model } = await getChatAiConfig();

    const response = await openAI.post('/chat/completions', {
      model,
      messages: [
        {
          role: 'user',
          content: `${content} ${userPrompt}`,
        },
      ],
      max_tokens: 150,
      temperature: 0.7,
    });

    chatCounter += 1;

    return {
      text: response.data.choices[0].message.content,
    };
  } catch (error) {
    console.error('Error generating text:', error);
    return {
      text: 'Maaf, ada masalah dalam menghasilkan jawaban.',
      sources: [],
    };
  }
};

export const resetChatCounter = () => {
  chatCounter = 0;
};

/** @param {string} cleanArticle */
export const summarizetext = async cleanArticle => {
  const prompts = `dari berita ini saya mau kamu hanya bahas point penting dari beritanya saja, buat jadi bullet yang menjelaskan beritanya tanpa harus kamu bold point pentingnya, batasan bulletnya hanya 3 sampai 5 tergantun panjang beritanya saja, dan nanti panjang bulletin beritanya jadikan hanya 15 kata saja."${cleanArticle}"`;
  const response = await openAI.post('/chat/completions', {
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompts }],
    max_tokens: 500,
  });
  return response.data.choices[0].message.content;
};

// =================================== AUTH ===================================

const GRANT_TYPE = Config.GRANT_TYPE;
const API_KEY = Config.API_KEY;
const SECRET_KEY = Config.SECRET_KEY;
const API_URL = Config.API_URL;

export const auth = `${API_URL}oauth/token/`;
export const authData = {
  grant_type: GRANT_TYPE,
  api_key: API_KEY,
  secret_key: SECRET_KEY,
};
export const authConfig = {
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/vnd.promedia+json; version=1.0',
  },
};

// =================================== HEADLINE ===================================

export const headline = `${API_URL}article/headline/`;

// =================================== READ ARTICLE ===================================

/**
 * @typedef {{
 * id: number,
 * name: string,
 * slug: string
 * }} Tag
 * */

/**
 * @typedef {{
 * id: number,
 * title: string,
 * site: {
 * id: number,
 * name: string,
 * alias: string,
 * url: string,
 * title: string,
 * description: string,
 * keyword: string
 * },
 * section: {
 * id: number,
 * name: string,
 * title: string,
 * description: string,
 * keyword: string,
 * alias: string,
 * parent: any,
 * },
 * description: string,
 * content: string,
 * photo_url: string,
 * thumb_url: string,
 * url: string,
 * short_url: string?,
 * old_url: string?,
 * allow_comment: number,
 * allow_wp: number,
 * script_tracking: any?,
 * published_by: {
 * id: number,
 * name: string,
 * email: string,
 * profile: string,
 * photo: string,
 * },
 * published_date: string,
 * created_date: string,
 * modified_date: string,
 * old_id: any?,
 * photo: {
 * src: string,
 * block: string,
 * crop: string,
 * caption: string,
 * author: string,
 * source: string,
 * credit: string,
 * watermark: string
 * }[],
 * iframe: any[],
 * author: {
 * id: number,
 * name: string,
 * email: string,
 * profile: string,
 * photo: string
 * }[],
 * related: any[],
 * source: any[],
 * tag: Tag[],
 * topic: any[],
 * next_article: any?
 * }} ArticleDetail
 */

/**
 * @typedef {{
 * data: {
 * detail: ArticleDetail
 * },
 * meta: {
 * code: number,
 * message: string,
 * status: boolean,
 * },
 * }} ReadArticleResponse
 */

export const readArticle = `${API_URL}article/read/`;

// =================================== TRENDING / POPULAR ===================================

export const popular = `${API_URL}popular/`;

// =================================== EDITOR PICK ===================================

export const editorPick = `${API_URL}article/editor-pick/`;

// =================================== LATEST ===================================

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
 * section: {
 * id: number,
 * name: string,
 * alias: string,
 * },
 * content_type: string,
 * is_video_content: number,
 * site: {
 * id: number,
 * name: string,
 * url: string,
 * alias: string,
 * },
 * like_count: number,
 * region: string,
 * icon: number,
 * }} NewsArticle
 */

/**
 * @typedef {{
 * latest: NewsArticle[],
 * page: number,
 * region: string,
 * total: number,
 * total_page: number,
 * }} LatestEndPointNewsList
 */

/**
 * @typedef {{
 * data: {
 * list: LatestEndPointNewsList
 * },
 * meta: {
 * code: number,
 * message: string,
 * status: boolean
 * },
 * }} LatestEndPointResponse
 */

export const latestEndPoint = `${API_URL}article/latest/`;

// =================================== REFERENCE SITE ===================================

export const site = `${API_URL}reference/site/`;

// =================================== TAG ARTICLE ===================================

export const tagArticle = `${API_URL}article/tag/`;

// =================================== SEARCH ===================================

export const search = `${API_URL}article/search/`;

// =================================== AI SERVICE API ===================================

const FASTAPI_BACKEND_ENDPOINT = Config.FASTAPI_BACKEND_ENDPOINT

const apiClient = axios.create({
  baseURL: FASTAPI_BACKEND_ENDPOINT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
});

// Add request interceptor to include Firebase auth token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      // Get Firebase user token
      const auth = require('@react-native-firebase/auth').default;
      const currentUser = auth().currentUser;
      
      if (currentUser) {
        const token = await currentUser.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        console.warn('[API Request] No authenticated user found');
      }
    } catch (error) {
      console.error('[API Request] Error getting Firebase token:', error);
    }
 
    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// Add response interceptor to log successful connections
apiClient.interceptors.response.use(
  (response) => {
    console.log(`[API Success] ${response.config.method?.toUpperCase()} ${response.config.url} - Status: ${response.status}`);
    return response;
  },
  (error) => {
    if (error.response) {
      console.error(`[API Error] ${error.config?.method?.toUpperCase()} ${error.config?.url} - Status: ${error.response.status}`);
      console.error(`[API Error Data]`, error.response.data);
    } else if (error.request) {
      console.error(`[API Error] No response received from ${error.config?.url}`);
    } else {
      console.error(`[API Error]`, error.message);
    }
    return Promise.reject(error);
  }
);

/**
 * Mengambil riwayat chat user untuk fitur "Lanjutkan"
 * @param {number | string} userId
 */
export const getChatHistory = async (userId) => {
  try {
    const response = await apiClient.get(`/api/v1/tools/history/${userId}`);
    console.log(`[getChatHistory] Successfully fetched history for user ${userId}`);
    
    // Check if response has the expected structure
    if (response.data?.status === 'success' && response.data?.data) {
      const historyData = response.data.data;
      
      // If there are messages, parse them
      if (historyData.messages && Object.keys(historyData.messages).length > 0) {
        const messages = historyData.messages;
        
        // Convert messages object to array and sort by timestamp
        const messagesArray = Object.entries(messages).map(([key, message]) => ({
          ...message,
          id: key
        })).sort((a, b) => a.timestamp - b.timestamp);
        
        const parsedHistory = parseChatHistoryMessages(messagesArray);
        
        
        // Return just the title for welcome screen, but keep full data for chat continuation
        return {
          title: historyData.title || 'Chat Sebelumnya',
          messages: parsedHistory,
          created_at: historyData.created_at
        };
      }
    }
    
    // Return null if no valid history found
    return null;
  } catch (error) {
    console.error('[getChatHistory] Error fetching chat history:', error);
    return null;
  }
};

/**
 * @typedef {{
 * role: 'bot',
 * content: string,
 * sources: any[],
 * citations: any[]
 * }} BotMessage
 */

/**
 * @param {string} prompt
 * @param {number | string | null | undefined} userId
 * @param {boolean} isNewSession
 * @returns {Promise<BotMessage>}
 */
export const generateMessage = async (prompt, userId, isNewSession = false) => {
  try {
    const finalUserId = userId ? String(userId) : "guest_user";

    const payload = {
      message: prompt,
      user_id: finalUserId,
      is_new_session: isNewSession,
    };

    console.log('[generateMessage] Sending Payload to MP-Backend:', JSON.stringify(payload, null, 2));

    const response = await apiClient.post('/api/v1/tools/chat', payload);

    console.log('[generateMessage] ✅ MP-Backend connection successful');

    // Handle structured tool response for news articles
    if (response?.data?.tool_response?.results && Array.isArray(response.data.tool_response.results)) {
      return formatArticleListResponse(
        response.data.tool_response.results,
        response.data.citations || [],
        response.data.response || response.data.content || null
      );
    }

    // Handle 'articles' type response
    if (response?.data?.type === 'articles' && response?.data?.content?.results && Array.isArray(response.data.content.results)) {
      return formatArticleListResponse(
        response.data.content.results,
        response.data.citations || [],
        response.data.response || response.data.content?.text || null
      );
    }

    // Handle single detailed article response
    if (response?.data?.type === 'article_detail' && response?.data?.content) {
      return formatArticleDetailResponse(
        response.data.content,
        response.data.citations || [],
        response.data.response || null
      );
    }

    // Handle text responses
    if (response?.data?.type === 'text') {
      return formatTextResponse(
        response.data.content || 'No content provided',
        response.data.citations || []
      );
    }

    // Handle plain response field
    if (response?.data?.response) {
      return formatTextResponse(
        response.data.response,
        response.data.citations || []
      );
    }

    // Handle raw string response
    if (typeof response.data === 'string') {
      return formatTextResponse(response.data, []);
    }

    console.error('Unknown response format:', response.data);
    throw new Error('Unexpected response format');

  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('API Error:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        config: { url: error.config?.url, method: error.config?.method, data: error.config?.data },
      });
      
      throw error;
    } else {
      console.error('An unexpected error occurred:', error);
      throw error;
    }
  }
};