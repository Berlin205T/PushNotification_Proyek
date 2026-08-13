// @ts-check

/**
 * Helper function to parse URLs in text and replace with citation numbers
 * @param {string} text - The text containing URLs
 * @param {Array<any>} citations - Array of citation objects
 * @returns {{parsedText: string, orderedCitations: Array<any>}}
 */
export const parseUrlsAndCreateCitations = (text, citations = []) => {
  
  // Regular expression to match URLs within square brackets
  const urlRegex = /\[(https?:\/\/[^\]]+)\]/g;
  const foundUrls = [];
  let parsedText = text;
  
  // Extract all URLs from the text (including duplicates)
  let match;
  while ((match = urlRegex.exec(text)) !== null) {
    foundUrls.push(match[1]);
  }
  
  
  // Create ordered citations based on FIRST URL appearance only
  /** @type {Array<{url: string, title: string, name: string, published_date: string}>} */
  const orderedCitations = [];
  const urlToCitationMap = new Map();
  
  foundUrls.forEach((url) => {
    if (!urlToCitationMap.has(url)) {
      const citationNumber = orderedCitations.length + 1;
      urlToCitationMap.set(url, citationNumber);
      
      // Find matching citation from backend
      const matchingCitation = citations.find(c => c.url === url);
      
      
      if (matchingCitation) {
        orderedCitations.push(matchingCitation);
      } else {
        console.warn(`Citation not found for URL: ${url}`);
        orderedCitations.push({
          url: url,
          title: url,
          name: 'Unknown Source',
          published_date: new Date().toISOString()
        });
      }
    }
  });
  
  
  // Replace ALL occurrences of [URL] with [citation number]
  // Use a function to ensure consistent replacement
  urlToCitationMap.forEach((citationNumber, url) => {
    // Escape special regex characters in URL
    const escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const urlPattern = new RegExp(`\\[${escapedUrl}\\]`, 'g');
    parsedText = parsedText.replace(urlPattern, `[${citationNumber}]`);
  });
  
  
  return { parsedText, orderedCitations };
};