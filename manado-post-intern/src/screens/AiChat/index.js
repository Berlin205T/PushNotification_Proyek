import React, {useState, useRef, useEffect, useContext} from 'react';
import {
  View,
  SafeAreaView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Keyboard
} from 'react-native';
import {generateMessage, getChatHistory} from '../../api'; 
import NetInfo from '@react-native-community/netinfo';
import {TopBar, WelcomeScreen, MessageList, MessageInput} from './component';
import PreviousHistory from './component/PreviousHistory';
import ErrorScreen from './component/ErrorScreen';
import {useErrorNotification} from '../../context/ErrorNotificationContext';
import { AuthContext } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

const ChatAI = () => {
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState(''); // NEW: for typewriter effect
  const [status, setStatus] = useState("normal");
  const [lastHistoryTitle, setLastHistoryTitle] = useState(null);
  const [isHistoryActive, setIsHistoryActive] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [errorType, setErrorType] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(true); // NEW
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const scrollViewRef = useRef();
  const {showError} = useErrorNotification();
  const navigation = useNavigation();
  const { mpUser } = useContext(AuthContext);
  const userId = mpUser?.uid;
  const showWelcome = messages.length === 0;
  
  // Mengambil judul ditampilkan di tombol "Lanjutkan"
  useEffect(() => {
    setHistoryLoading(true); // Start loading when screen mounts or userId changes
    refreshHistory();
  }, [userId]);

  const handleContinueHistory = async () => {
    setLoading(true);
    try {
      const history = await getChatHistory(userId);
      if (history && history.messages) {
        setMessages(history.messages);
        setIsHistoryActive(true);
        setStatus('normal');
      } else {
        showError("History tidak ditemukan.");
      }
    } catch (error) {
      showError("Gagal memuat history.");
    } finally {
      setLoading(false);
    }
  };

  const refreshHistory = async () => {
    if (!userId) {
      setHistoryLoading(false);
      return;
    }
    try {
      // Ambil data terbaru dari server
      const history = await getChatHistory(userId);
      
      // Cek apakah ada data title
      if (history && history.title) {
        setLastHistoryTitle(history.title);
      } else {
        setLastHistoryTitle(null);
      }
    } catch (e) {
      setLastHistoryTitle(null);
      console.log("Gagal refresh history:", e);
    } finally {
      setHistoryLoading(false);
    }
  };

  const typewriterEffect = (text, citations) => {
    // Split by spaces but keep them, filter out empty strings
    const parts = text.split(/(\s+)/).filter(part => part.length > 0);
    let currentIndex = 0;
    let accumulatedText = '';
    setStreamingText('');
    
    const interval = setInterval(() => {
      if (currentIndex < parts.length) {
        accumulatedText += parts[currentIndex];
        setStreamingText(accumulatedText);
        currentIndex++;
      } else {
        clearInterval(interval);
        const botMessage = {
          role: 'assistant',
          content: text,
          citations: citations
        };
        setMessages(prevMessages => [...prevMessages, botMessage]);
        setStreamingText('');
        setLoading(false);
      }
    }, 20); // 20ms per word chunk
  };

  const handleGenerateText = async (currentPrompt) => {
    if (!currentPrompt.trim()) return;

    // Check subscription status before proceeding
    if (mpUser?.subscription?.isExpired) {
      setErrorType('subscriptionExpired');
      return;
    }

    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      setIsOffline(true);
      return;
    }

    const userMessage = {role: 'user', content: currentPrompt};
    setMessages(prevMessages => [...prevMessages, userMessage]);
    setPrompt('');
    
    // Scroll to show user's message after it's added
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({animated: true});
    }, 100);
    
    setLoading(true);
    setErrorType(null); // Clear any previous errors

    const isNewSession = !isHistoryActive && messages.length === 0;

    try {
      const botMessage = await generateMessage(currentPrompt, userId, isNewSession);
      // Start typewriter effect instead of immediately adding message
      typewriterEffect(botMessage.content, botMessage.citations);
      setIsHistoryActive(true);
    } catch (error) {
      console.error('Error:', error);
      
      // Check if it's an Axios error with response
      if (error.response) {
        // Server responded with error status
        if (error.response.status === 429) {
          setErrorType('rateLimit');
        } else {
          setErrorType('networkError');
        }
      } else if (error.request) {
        // Request was made but no response received (network error)
        setErrorType('networkError');
      } else {
        // Something else happened
        setErrorType('networkError');
      }
      setLoading(false);
    }
  };

  const handlePromptSelection = selectedPrompt => {
    handleGenerateText(selectedPrompt);
  };

  const handleNewChat = () => {
    setMessages([]); 
    setPrompt(''); 
    setStreamingText(''); // NEW: Clear streaming text
    setStatus('normal');
    setIsHistoryActive(false);
    refreshHistory();
  };

  const handleRetryConnection = () => {
    setIsOffline(false);
  };

  const handleRetry = () => {
    setErrorType(null);
  };

  const handleNewChatFromError = () => {
    // Reset all states to go back to welcome screen
    setErrorType(null);
    setMessages([]);
    setPrompt('');
    setIsHistoryActive(false);
  };

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (errorType) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <TopBar />
        <ErrorScreen 
          onRetry={handleRetry}
          onNewChat={handleNewChatFromError}
          errorType={errorType}
          onSubscribe={() => navigation.navigate('Subscription')}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <TopBar />
        
        <View style={styles.contentContainer}>
          {isOffline ? (
            <ErrorScreen onRetry={handleRetryConnection} />
          ) : showWelcome ? (
            <>
              <WelcomeScreen 
                onPromptSelected={handlePromptSelection} 
                hidePrompts={isKeyboardVisible}
              />
              <PreviousHistory
                title={lastHistoryTitle}
                onContinue={handleContinueHistory}
                loading={historyLoading}
                hide={isKeyboardVisible}
              />
            </>
          ) : (
            <MessageList 
              messages={messages}
              loading={loading}
              streamingText={streamingText} // NEW: Pass streaming text
              scrollViewRef={scrollViewRef}
              onNewChat={handleNewChat}
              status={status}
              setStatus={setStatus}
            />
          )}
        </View>

        {!isOffline && (
          <MessageInput
            prompt={prompt}
            setPrompt={setPrompt}
            handleGenerateText={() => {
              Keyboard.dismiss(); // Hide the keyboard after sending
              handleGenerateText(prompt);
            }}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#DFE8ED',
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    backgroundColor: '#DFE8ED',
    justifyContent: 'space-between' 
  },
});

export default ChatAI;