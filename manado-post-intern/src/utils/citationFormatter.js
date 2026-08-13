import React from 'react';
import { Text } from 'react-native';

/**
 * Converts text with citation patterns [1], [2], etc. into React Native Text components
 * with superscript styling for the citation numbers
 * @param {string} text - The text containing citations like [1], [2]
 * @param {object} baseStyle - Base text style to apply
 * @param {function} onCitationPress - Optional callback when citation is pressed
 * @returns {React.ReactNode[]} Array of Text components
 */
const superscriptMap = {
  '0': '\u2070',
  '1': '\u00B9',
  '2': '\u00B2',
  '3': '\u00B3',
  '4': '\u2074',
  '5': '\u2075',
  '6': '\u2076',
  '7': '\u2077',
  '8': '\u2078',
  '9': '\u2079',
};

function toSuperscript(numStr) {
  return numStr.split('').map(d => superscriptMap[d] || d).join('');
}

export const formatTextWithCitations = (text, baseStyle = {}, onCitationPress = null) => {
  if (!text) return [<Text key="0" style={baseStyle}>{text}</Text>];

  // 1. Ensure citations always come before the period (e.g. "text.[1]" => "text[1].")
  let normalizedText = text.replace(/(\.|\?|!|,)\s*(\[\d+\])/g, '$2$1');

  // 2. Ensure only a single space between citations, and no space between citation and text
  // Replace any sequence like ][, ][,][,];[ etc. with '] ['
  normalizedText = normalizedText.replace(/]\s*[,;:\/\\]?\s*\[/g, '] [');
  // Also handle cases where citations are directly adjacent: [1][2] => [1] [2]
  normalizedText = normalizedText.replace(/]\s*\[/g, '] [');
  // Remove extra spaces between citations: [1]   [2] => [1] [2]
  normalizedText = normalizedText.replace(/]\s{2,}\[/g, '] [');
  // Remove any space between citation and following text (e.g. "text [1]" => "text[1]")
  normalizedText = normalizedText.replace(/([^\[])\s+(\[\d+\])/g, '$1$2');
  // Remove any space between citation and following text (e.g. "[1] text" => "[1]text" only if text is not another citation)
  normalizedText = normalizedText.replace(/(\[\d+\])\s+([^\[\]\s])/g, '$1$2');

  const citationRegex = /\[(\d+)\]/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = citationRegex.exec(normalizedText)) !== null) {
    let textBefore = normalizedText.substring(lastIndex, match.index);
    if (textBefore) {
      parts.push(
        <Text key={`text-${key++}`} style={baseStyle}>
          {textBefore}
        </Text>
      );
    }

    // Add the citation as superscript
    const citationNumber = match[1];
    const superscript = toSuperscript(citationNumber);

    parts.push(
      <Text
        key={`citation-${key++}`}
        style={{
          ...baseStyle,
          color: "#256196",
          fontWeight: '600',
        }}
        onPress={onCitationPress ? () => onCitationPress(citationNumber) : undefined}
      >
        {superscript}
      </Text>
    );

    // Add a space after the citation only if the next character is another citation
    const nextChar = normalizedText[match.index + match[0].length];
    if (
      citationRegex.lastIndex < normalizedText.length &&
      nextChar === '['
    ) {
      parts.push(
        <Text key={`space-${key++}`} style={baseStyle}>
          {' '}
        </Text>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < normalizedText.length) {
    parts.push(
      <Text key={`text-${key++}`} style={baseStyle}>
        {normalizedText.substring(lastIndex)}
      </Text>
    );
  }

  // If no citations found, return original text
  return parts.length > 0 ? parts : [<Text key="0" style={baseStyle}>{text}</Text>];
};

/**
 * Removes citation brackets from text for plain text scenarios
 * @param {string} text
 * @returns {string}
 */
export const stripCitationBrackets = (text) => {
  if (!text) return text;
  return text.replace(/\[(\d+)\]/g, '$1');
};