// @ts-check
import { Image, TouchableOpacity } from "react-native"
import { TextInter, Gap } from "../../../../components"
import { theme } from "../../../../assets"
import moment from "moment"
/** @typedef {import("../..").NewsArticle} NewsArticle */

/**
 * @param {{
 *  articleData: NewsArticle,
 *  onPress: () => void,
 * }} Props
 */
const RelatedNewsListItem = ({ articleData, onPress }) => {
    return (<TouchableOpacity onPress={onPress}>
        <Image style={{
            height: 242,
            width: '100%',
        }} source={{ uri: articleData?.photo_url }} />
        <TextInter style={{
            fontFamily: theme.fonts.inter.semiBold,
            fontSize: 14,
            color: theme.colors.dark1,
            marginHorizontal: 10,
            marginTop: 5,
        }} numberOfLines={3}>
            {articleData?.title}
        </TextInter>
        <Gap height={4} />
        <TextInter style={{
            marginHorizontal: 10,
        }}>
            {moment(articleData?.published_date).format('DD MMMM YYYY hh:mm a')}
        </TextInter>
        <Gap height={24} />
    </TouchableOpacity>)
}

export default RelatedNewsListItem