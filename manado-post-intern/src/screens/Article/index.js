// @ts-check

import { removeElement } from 'domutils';
import moment from 'moment';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import RenderHtml, { Element } from 'react-native-render-html';
import { IMGMPTextPrimary, IMGYourAds, theme } from '../../assets';
import { Actions, BackButton, Gap, More, TextInter, TimeStamp } from '../../components';
import TtsArticleButton from '../../components/atoms/TtsArticleButton';
import { useNews } from '../../context/NewsContext';
import { StatusBarContext } from '../../context/StatusBarContext';
import { screenHeightPercentage, screenWidth } from '../../utils';
import { Card as TrendingCard } from '../Trending/components';
import ImagePlaceholder from './components/SkeletonPlaceholder/ImagePlaceholder';
import NewsPlaceholder from './components/SkeletonPlaceholder/NewsPlaceholder';
import RelatedNewsPlaceholder from './components/SkeletonPlaceholder/RelatedNewsPlaceholder';

/** @typedef {import("../../routes").RoutesParam} RoutesParam */
// /** @typedef {import('../../api').ArticleDetail} ArticleDetail */
// /** @typedef {import('../../api').NewsArticle} NewsArticle */
// /** @typedef {import('../../api').LatestEndPointResponse} LatestEndPointResponse */
/** @typedef {import('../../systems/news/infra/adapters').MpArticle} MpArticle */

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'Article'>} props */
const Article = ({ route, navigation }) => {
  // Destructure `articleId` from the navigation route parameters. This ID is used to fetch the specific article.
  const { articleId } = route.params;
  // const { token } = useContext(TokenContext);
  const { service: newsFetcherService } = useNews()
  const statusBarContext = useContext(StatusBarContext);

  // const [article, setArticle] = useState(/** @type {ArticleDetail | null} */(null));
  // const [latest, setLatest] = useState(/** @type {NewsArticle[] | null} */(null));
  const [article, setArticle] = useState(/** @type {MpArticle | null} */(null))
  const [latest, setLatest] = useState(/** @type {MpArticle[]} */([]))

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (!statusBarContext)
        return;

      statusBarContext.setStyle({ backgroundColor: 'transparent', barStyle: 'default' })
    })
    console.log('[Article] Screen loaded with params: ', route.params)

    return unsubscribe
  }, [navigation])

  // /**
  //  * Custom handler for links pressed within the rendered HTML content.
  //  * This allows for in-app navigation for specific internal links.
  //  * @param {*} _ - The event object (unused).
  //  * @param {string} href - The URL of the link that was pressed.
  //  */
  // const handleLinkPress = (_, href) => {
  //   // Use regex to check if the link follows an internal article pattern (e.g., "/12345/some-article-slug").
  //   const match = href.match(/\/\d+\/(.+)/);

  //   if (match && match[1]) {
  //     // If it's an internal link, extract the slug, format it as a search query.
  //     const query = match[1].replace(/-/g, ' ').trim();

  //     // Perform a search with the query to find the corresponding article ID.
  //     axios.get(search, {
  //       headers: {
  //         'Accept': 'application/vnd.promedia+json; version=1.0',
  //         'Authorization': `Bearer ${token}`,
  //       },
  //       params: { q: query, page: 1 },
  //     }).then(response => {
  //       // Once found, get the ID of the first result.
  //       const articleId = response.data.data.list.latest[0].id;

  //       navigation.push('Article', { articleId });
  //     }).catch(error => {
  //       ToastAndroid.show(error.message, ToastAndroid.SHORT);
  //     });
  //   } else {
  //     // If it's a standard external link, open it in the device's default browser.
  //     Linking.openURL(href);
  //   }
  // };

  useEffect(() => {
    const init = async () => {
      const service = await newsFetcherService()

      if (!service) {
        console.error('[Article] News Fetcher Service failed to initialize')
        return
      }

      //get the article detail first

      try {
        const id = articleId?.toString() || '0'
        const articleDetail = (await service.GetArticleDetail(id)).jsonContent

        if (!articleDetail) {
          console.error('[Article] Article detail is null')
          return
        }

        setArticle(articleDetail)
        // console.log('[Article] Article detail fetched successfully:', articleDetail)
      } catch (error) {
        console.error('[Article] Error fetching article detail:', error)
      }

      // get the latest articles
      try {
        const articlesList = (await service.GetLatest()).jsonContent

        if (!articlesList) {
          console.error('[Article] Latest article is null')
          return
        }

        setLatest(articlesList)
        // console.log('[Article] Latest article fetched successfully:', articlesList)
      } catch (error) {
        console.error('[Article] Error fetching latest article:', error)
      }

    }

    init();
  }, []);

  const domVisitors = useMemo(() => {
    if (!article?.contentHtml)
      return undefined

    /** * @param {Element} node */
    const searchForFigureWithImg = (node) => {
      // Edge Case: Null, undefined, or empty inputs
      if (!node) return null;

      // Recursive depth-first search helper to find the target <img> node
      /** 
       * @param {Element | null} curr 
       * @returns {Element | null}
       */
      const findTargetImg = (curr) => {
        if (!curr) return null;

        // Check if the current node is a matching <img> element
        if (curr.type === 'tag' && curr.name === 'img') {
          const src = curr.attribs?.src;

          // Edge Case: Check that src is present and is a string before calling .includes
          if (src && typeof src === 'string' && (src.includes('jawapos') || src.includes('cdn-jjmn'))) {
            return curr;
          }
        }

        // Recursively search children if they exist
        if (Array.isArray(curr.children) && curr.children.length > 0) {
          for (const child of curr.children) {
            const found = findTargetImg(/** @type {Element} */(child));
            if (found) return found;
          }
        }

        return null;
      };

      const targetImg = findTargetImg(node);
      if (!targetImg) return null;

      // Walk up the DOM hierarchy from the image to find the outermost wrapping <figure>
      let current = targetImg.parent;
      let outermostFigure = null;

      while (current) {
        if (current.type === 'tag' && /** @type {Element} */(current).name === 'figure') {
          outermostFigure = current;
        }
        // Stop walking up if we reach the original boundary root node.
        // This prevents escaping the scope of the element being evaluated.
        if (current === node) {
          break;
        }
        current = current.parent;
      }

      // Return the outer figure if found, otherwise return the image itself as a fallback
      return outermostFigure || targetImg;
    }

    /** @type {import('react-native-render-html').DomVisitorCallbacks} */
    const impl = {
      onDocument: doc => {
        const imageContainer = searchForFigureWithImg(/** @type {Element} */(doc))

        console.log(imageContainer)

        if (imageContainer)
          removeElement(imageContainer)
      },
    }

    return impl
  }, [article?.contentHtml])

  // ==> RENDER: LOADING STATE
  // If `article` is null, it means data is still being fetched.
  // Show a skeleton loader to provide a good user experience.
  if (!article) {
    return (
      <View style={styles.container}>
        <ScrollView>
          {/* Shows a back button for navigation. */}
          <View style={styles.backButtonContainer}>
            <BackButton />
          </View>

          {/* Shows a placeholder for the main article image. */}
          <ImagePlaceholder />

          <View style={styles.innerContainer}>

            <View style={styles.articleContainer}>
              {/* Shows a placeholder for the publisher logo. */}
              <Image style={styles.mp} source={IMGMPTextPrimary} />

              {/* Shows placeholders for the title, timestamp, and article content. */}
              <NewsPlaceholder />

              <Gap height={16} />

              {/* Shows a placeholder for an advertisement. */}
              <Image style={styles.ads} source={IMGYourAds} />

              <Gap height={8} />

              {/* Shows a placeholder for the "Related News" section title. */}
              <View style={styles.sectionTitleContainer}>
                <TextInter style={styles.sectionTitle}>Related News</TextInter>
              </View>

              {/* Shows a list of placeholders for related news cards. */}
              {[...Array(4)].map((_, index) => (
                <View key={index}>
                  <RelatedNewsPlaceholder />
                </View>
              ))}

              {/* Shows a placeholder for the "Berita Terkini" (Latest News) section title. */}
              <View style={styles.sectionTitleContainer}>
                <TextInter style={styles.sectionTitle}>
                  Berita Terkini
                </TextInter>
              </View>

              {/* Shows a list of placeholders for latest news cards. */}
              {[...Array(4)].map((_, index) => (
                <View key={index}>
                  <RelatedNewsPlaceholder />
                </View>
              ))}

              {/* Shows a placeholder for the "More" button. */}
              <More />

              {/* Adds empty space at the bottom to ensure content can scroll above the floating action bar. */}
              <Gap height={380} />
            </View>

          </View>
        </ScrollView>
      </View>
    );
  }

  // ==> RENDER: LOADED STATE
  // This is rendered once the `article` data is available.
  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Renders a back button, positioned over the main image. */}
        <View style={styles.backButtonContainer}>
          <BackButton />
        </View>

        {/* Renders the main article image fetched from the API. */}
        <Image style={styles.image} source={{ uri: article?.thumbnailUrl }} />

        {/* This container holds the scrollable content. The negative margin pulls it up over the image. */}
        <View style={styles.innerContainer}>
          <View style={styles.articleContainer}>
            {/* Renders the publisher's logo. */}
            <Image style={styles.mp} source={IMGMPTextPrimary} />

            {/* Renders the article's title. */}
            <TextInter style={{ fontSize: 24, fontFamily: theme.fonts.inter.semiBold }}>
              {article?.title}
            </TextInter>
            <Gap height={7} />

            {/* Renders the image caption, if available. */}
            {/* {article?.photo[0]?.caption && (
              <TextInter style={{ color: theme.colors.storyTextGray }}>
                Gambar: {article?.photo[0]?.caption}
              </TextInter>
            )} */}
            <Gap height={7} />

            {/* Renders the timestamp and the Text-to-Speech (TTS) button side-by-side. */}
            <View style={styles.TtsButton}>
              {/* <TimeStamp data={article?.pubDate} />  article?.pubDate is a unixms */}
              <TimeStamp data={moment(article?.pubDate).format('YYYY-MM-DD HH:mm:ss')} />
              <View style={styles.WrapTts}>
                <TtsArticleButton
                  article={article?.contentHtml}
                  title={article?.title}
                  id={articleId}
                />
              </View>
            </View>
            <Gap height={7} />

            {/* Renders the list of authors with their photos and names. */}
            {/* {article?.author.map((item, index) => {
              return (
                <View style={styles.authorContainer} key={index}>
                  <View style={styles.authorImageContainer}>
                    {item?.photo && (
                      <Image
                        style={styles.authorImage}
                        source={{ uri: item.photo }}
                      />
                    )}
                  </View>
                  <Gap width={4} />
                  <TextInter style={styles.authorName}>{item.name}</TextInter>
                </View>
              );
            })} */}
            <TextInter style={styles.authorName}>{article?.creator}</TextInter>

            {/* This container holds the main body of the article. */}
            <View style={styles.articleTextContainer}>
              {/* Renders the article content from an HTML string. */}
              {article && (
                <RenderHtml
                  baseStyle={{ color: 'black' }}
                  tagsStyles={{ p: { marginBottom: 8, lineHeight: 22 } }}
                  source={{ html: article?.contentHtml }}
                  // renderersProps={{
                  //   a: { onPress: handleLinkPress }, // Attaches the custom link handler.
                  // }}
                  // ignoreDomNode={ignoreDomNodeHandler}
                  domVisitors={domVisitors}
                />

              )}
              <Gap height={10} />

              {/* Renders the "Related Tags" section title. */}
              {/* <TextInter style={styles.tagTerkait}>Tag Terkait</TextInter>
              <Gap height={10} /> */}

              {/* Renders a horizontal list of clickable tags. */}
              {/* <CategoryHorizontal categories={article?.tag} onTagPress={tag => navigation.navigate('MoreNews', { tag })} /> */}
            </View>
          </View>

          <Gap height={16} />

          {/* Renders an advertisement image. */}
          <Image style={styles.ads} source={IMGYourAds} />

          {/* Renders the "Berita Terkini" (Latest News) section title. */}
          <View style={styles.sectionTitleContainer}>
            <TextInter style={styles.sectionTitle}>Berita Terkini</TextInter>
          </View>
          {/* Renders the first 5 latest articles using the `TrendingCard` component. */}
          {latest?.slice(0, 5).map((item, i) => (
            <TrendingCard key={i} number={i + 1} item={item} />
          ))}

          {/* Renders a "More" button, likely to navigate to a full list of latest news. */}
          <More />

          {/* Adds empty space at the bottom to ensure content can scroll above the floating action bar. */}
          <Gap height={380} />

        </View>

      </ScrollView>

      {/* Renders the floating action bar at the bottom of the screen. */}
      <View style={styles.actionContainer}>
        {/* Renders action buttons like 'like', 'comment', 'share'. */}
        <Actions border={false} type="big" item={article} />

        {/* Renders the button that allows the user to summarize the article. */}
        {/* <SummarizeFloatingButton
          article={article?.content}
          title={article?.title}
        /> */}
      </View>
    </View>
  );
};

export default Article;

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'black',
    flex: 1, // Take up the full screen height.
  },
  backButtonContainer: {
    position: 'absolute', // Position absolutely relative to the parent `container`.
    top: screenHeightPercentage('5%'), // Position from the top.
    left: 25,
    zIndex: 50, // Ensure the button is rendered on top of other elements like the image.
  },
  image: {
    width: '100%',
    height: 300,
  },
  innerContainer: {
    backgroundColor: theme.colors.MPWhite2,
    // These styles create the "scooped" effect where the content view sits on top of the image.
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -26, // This negative margin pulls the container up, overlapping with the image.
    overflow: 'hidden', // Hides the corners that would otherwise stick out due to the radius.
    zIndex: 1000, // Renders this container above the main image but below the back button.
  },
  articleContainer: {
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderRadius: 24,
  },
  mp: {
    width: 139,
    resizeMode: 'contain',
  },
  authorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authorImageContainer: {
    width: 20,
    height: 20,
    borderRadius: 20,
    backgroundColor: theme.colors.white,
  },
  authorImage: {
    width: 20,
    height: 20,
    borderRadius: 20,
  },
  authorName: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 14,
    color: theme.colors.MPBlue0,
  },
  articleTextContainer: {
    padding: 10,
  },
  articleText: {
    fontSize: 16,
    color: '#232324',
    lineHeight: 24,
  },
  tagTerkait: {
    fontSize: 14,
    color: theme.colors.MPBlue1,
  },
  ads: {
    width: screenWidth(),
    resizeMode: 'contain',
    height: 100,
  },
  sectionTitleContainer: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 24,
  },
  sectionTitle: {
    fontFamily: theme.fonts.inter.bold,
    fontSize: 24,
    color: theme.colors.MPGrey2,
  },
  actionContainer: {
    position: 'absolute', // Fix the container to the screen.
    bottom: 0, // Anchor it to the bottom.
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderTopRightRadius: 24,
    borderTopLeftRadius: 24,
    borderColor: 'rgba(0,0,0,0.07)', // A subtle border/shadow effect.
    zIndex: 20, // Ensure it's on top of the scrollable content.
  },
  TtsButton: {
    flexDirection: 'row',
  },
  WrapTts: {
    left: 80,
    top: 10,
  },
});
