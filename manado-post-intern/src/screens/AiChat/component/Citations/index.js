import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import PropTypes from 'prop-types';
import { useNavigation } from '@react-navigation/native';

const Citations = ({ citations }) => {
  const navigation = useNavigation();

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';

    try {
      let date;

      // Handle relative dates like "3 days ago", "2 weeks ago"
      if (dateString.includes('ago')) {
        date = new Date();
        const parts = dateString.toLowerCase().split(' ');
        const value = parseInt(parts[0]);
        const unit = parts[1];

        if (unit.includes('day')) {
          date.setDate(date.getDate() - value);
        } else if (unit.includes('week')) {
          date.setDate(date.getDate() - value * 7);
        } else if (unit.includes('month')) {
          date.setMonth(date.getMonth() - value);
        } else if (unit.includes('year')) {
          date.setFullYear(date.getFullYear() - value);
        }
      }
      // Handle format like "Nov 16, 2025"
      else if (/^[A-Za-z]{3}\s+\d{1,2},\s+\d{4}$/.test(dateString.trim())) {
        const monthMap = {
          Jan: 0,
          Feb: 1,
          Mar: 2,
          Apr: 3,
          May: 4,
          Jun: 5,
          Jul: 6,
          Aug: 7,
          Sep: 8,
          Oct: 9,
          Nov: 10,
          Dec: 11,
        };

        const parts = dateString.trim().split(/\s+/);
        const month = monthMap[parts[0]];
        const day = parseInt(parts[1].replace(',', ''));
        const year = parseInt(parts[2]);

        date = new Date(year, month, day);
      }
      // Handle ISO format (2025-12-08) or other standard formats
      else {
        date = new Date(dateString);
      }

      // Validate date
      if (isNaN(date.getTime())) {
        console.warn(`Invalid date: ${dateString}`);
        return 'N/A';
      }

      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear().toString().slice(-2);

      return `${day}/${month}/${year}`;
    } catch (error) {
      console.error(`Error formatting date: ${dateString}`, error);
      return 'N/A';
    }
  };

  const handlePress = (citation) => {
    if (citation.id) {
      navigation.push('Article', { articleId: citation.id });
    } else if (citation.url) {
      Linking.openURL(citation.url);
    }
  };

  if (!citations || citations.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Sumber</Text>
      {citations.map((citation, index) => (
        <TouchableOpacity
          key={index}
          style={styles.citationItem}
          onPress={() => handlePress(citation)}
          activeOpacity={0.7}
        >
          <View style={styles.citationContent}>
            <Text style={styles.citationNumber}>{index + 1} </Text>
            <Text style={styles.citationTitle} numberOfLines={1} ellipsizeMode="tail">
              {citation.title}
            </Text>
            <Text style={styles.citationMeta}>
              {citation.name} : {formatDate(citation.published_date)}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
};

Citations.propTypes = {
  citations: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]), // <-- Add id prop type
      title: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      published_date: PropTypes.string.isRequired,
      url: PropTypes.string,
    })
  ),
};

Citations.defaultProps = {
  citations: [],
};

const styles = StyleSheet.create({
  container: {
    paddingLeft: 8,
    borderRadius: 8,
    marginVertical: 8,
  },
  header: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 12,
    marginLeft: 13,
  },
  citationItem: {
    backgroundColor: '#BBE0F5',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  citationContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  citationNumber: {
    fontSize: 8,
    fontWeight: '800',
    color: '#6B7280',
    marginRight: 2,
    marginTop: -5,
  },
  citationTitle: {
    fontWeight: '800',
    color: '#6B7280',
    fontSize: 11,
    flex: 1,
    flexShrink: 1,
  },
  citationMeta: {
    fontSize: 11,
    color: '#4B5563',
    flexShrink: 0,
    marginLeft: 1,
  },
});

export default Citations;