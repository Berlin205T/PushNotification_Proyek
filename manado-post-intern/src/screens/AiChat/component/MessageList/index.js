import React, {useEffect} from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Platform,
  Dimensions,
} from 'react-native';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';
import Citations from '../Citations';
import NewChatButton from '../NewChatButton';
import { formatTextWithCitations } from '../../../../utils/citationFormatter';

const MessageList = ({
  messages = [], 
  loading, 
  streamingText = '', // NEW
  scrollViewRef, 
  onNewChat
}) => {
  // Dynamic padding: add space when bot is generating, remove when done
  const isGenerating = loading || streamingText.length > 0;
  const screenHeight = Dimensions.get('window').height;
  
  // Calculate dynamic padding based on screen height (percentage-based)
  const dynamicPadding = screenHeight * 0.15; // 15% of screen height as empty space below
  
  // Scroll to position the last user message near the top when bot is generating
  useEffect(() => {
    if (isGenerating && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === 'user') {
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({animated: true});
        }, 100);
      }
    }
  }, [isGenerating, messages]);
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <NewChatButton onNewChat={onNewChat} />
      </View>

      <KeyboardAwareScrollView
        style={styles.chatContainer}
        contentContainerStyle={[
          styles.scrollContent,
          isGenerating && {paddingBottom: dynamicPadding} // Dynamic padding based on screen size
        ]}
        ref={scrollViewRef}
        keyboardShouldPersistTaps="handled"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
        showsVerticalScrollIndicator={false}>
        {messages.map((message, index) => (
          <React.Fragment key={index}>
            <View
              style={[
                styles.messageBubble,
                message.role === 'user' ? styles.userBubbleContainer : styles.botBubbleContainer,
              ]}>
              {message.role === 'user' ? (
                <View style={styles.userBubble}>
                  <Text style={styles.userText}>{message.content}</Text>
                </View>
              ) : (
                <View style={styles.botBubble}>
                  <Text style={styles.botText}>
                      {formatTextWithCitations(
                        message.content,
                        styles.botText
                      )}
                    </Text>
                </View>
              )}
            </View>
            {message.role !== 'user' && message.citations && message.citations.length > 0 && (
              <View style={styles.citationsWrapper}>
                <Citations citations={message.citations} />
              </View>
            )}
          </React.Fragment>
        ))}

        {/* Show streaming text during typewriter effect with formatting */}
        {streamingText && (
          <View style={[styles.messageBubble, styles.botBubbleContainer]}>
            <View style={styles.botBubble}>
              <Text style={styles.botText}>
                {formatTextWithCitations(streamingText, styles.botText)}
                <Text style={styles.cursor}>|</Text>
              </Text>
            </View>
          </View>
        )}

        {loading && !streamingText && (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Memproses...</Text>
            <ActivityIndicator size="small" color="#666" style={styles.loadingSpinner} />
          </View>
        )}

        {/* AI Disclaimer - only show when not generating */}
        {!isGenerating && messages.length > 0 && (
          <View style={styles.disclaimerContainer}>
            <Text style={styles.disclaimerText}>
              ChatMPT adalah AI dan dapat membuat kesalahan. Harap verifikasi jawaban secara teliti.
            </Text>
          </View>
        )}

      </KeyboardAwareScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#DFE8ED'},
  chatContainer: {flex: 1, paddingRight: 10, paddingLeft: 18},
  
  scrollContent: {
    flexGrow: 1,
  },

  // header
  header: {alignItems: 'flex-end', paddingTop: 8, paddingBottom: 16, paddingRight: 22, backgroundColor: '#DFE8ED'},
  newChatButton: {flexDirection: 'row', alignItems: 'center', backgroundColor: '#256196', borderRadius: 18, paddingHorizontal: 20, paddingVertical: 10},
  newChatText: {color: '#fff', fontSize: 13, fontWeight: '400', textTransform: 'lowercase'},
  newChatIcon: {color: '#DFE8ED'},

  // bubble
  messageBubble: {marginBottom: 10, maxWidth: '90%'},
  userBubbleContainer: {alignSelf: 'flex-end', marginRight: 12,},
  botBubbleContainer: {alignSelf: 'flex-start'},
  userBubble: {backgroundColor: '#D1D6D8', padding: 12, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomLeftRadius: 12},
  botBubble: {paddingLeft: 20, paddingVertical: 16,},
  userText: {color: '#365774', fontSize: 14, lineHeight: 20},
  botText: {color: '#706D6D', fontWeight: '500', fontSize: 14, lineHeight: 20, marginBottom: 8},

  cursor: {
    color: '#706D6D',
    fontWeight: '700',
  },

  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    alignSelf: 'flex-start',
    marginLeft: 16,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    marginRight: 8,
    marginBottom: 20,
  },
  loadingSpinner: {
    marginBottom: 20,
  },
  citationsWrapper: {
    alignSelf: 'flex-start',
    width: '90%',
    marginBottom: 10,
  },
  disclaimerContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default MessageList;
