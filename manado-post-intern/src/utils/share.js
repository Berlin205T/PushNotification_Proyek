// import { Share } from "react-native"
import Share from 'react-native-share';

export const whatsappShare = async (message, url) => {
  try {
    const ShareResponse = await Share.shareSingle({
      title: 'Coba liat ini yang qt share!',
      message: `Coba liat ini yang qt share!\n${message}`,
      social: Share.Social.WHATSAPP,
      url: url,
    });
    console.log('Share Response', ShareResponse);
  } catch (error) {
    console.log('Error', error);
  }
};

export const share = async (message, url) => {
  try {
    const ShareResponse = await Share.open({
      title: 'Coba liat ini yang qt share!',
      message: `Coba liat ini yang qt share!\n${message}`,
      url: url,
    });
    console.log('Share Response', ShareResponse);
  } catch (error) {
    console.log('Error', error);
  }
};
