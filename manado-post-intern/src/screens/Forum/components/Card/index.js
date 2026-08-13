// @ts-check
/* eslint-disable */

import { memo, useCallback, useState } from "react";
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { getTimeAgo } from "../../../../utils";
import { IcComments, IcDownvote, IcJournalist, IcQuilPen, IcShare, IcSubsBadge, IcTrash, IcUpvote, IcWarning } from "../../assets";
import ReportImage from "./ReportImage";
/** @typedef {import("../CardList").ForumPostExtra} ForumPostExtra */

/**
 * @param {{
 *  isVerified: boolean,
 *  submitVerification: (link: string) => void,
 * }} Props
 */
const VerificationWidget = ({ isVerified, submitVerification }) => {
    const [verification, setVerification] = useState(
        /** @type {{valid: boolean | null, link: string}} */
        ({
            valid: null,
            link: ''
        })
    )

    const handleLinkChange = useCallback(
        /** @param {string} link */
        link => {
            const urlRegex = /^https:\/\/(?:www\.)?manadopost\.?jawapos\.com(?:\/[^\s]*)?$/i;
            let valid = link.length > 0 && urlRegex.test(link);

            setVerification({ valid, link })
        }, [verification]);

    return <View>
        <View style={{ paddingHorizontal: 12, marginBottom: 15, }}>
            <TextInput
                style={{
                    borderWidth: 1,
                    //if it's still null means we haven't touched the input yet
                    borderColor: verification.valid === null || verification.valid ? '#ccc' : '#D32F2F',
                    borderRadius: 8,
                    paddingHorizontal: 15,
                    paddingVertical: 10,
                    fontSize: 14,
                    color: '#000',
                }}
                placeholder="Masukkan link verifikasi..."
                placeholderTextColor="#888"
                value={verification.link}
                onChangeText={handleLinkChange}
                autoCapitalize="none"
                keyboardType="url"
                editable={!isVerified} // Disable input if verified
            />
            {
                //we do a strict compare with boolean false because
                //verification.valid can be null, and null means
                //the we haven't touched it yet
                verification.valid === false &&
                <Text style={{
                    color: '#D32F2F',
                    fontSize: 12,
                    marginTop: 4,
                    marginLeft: 2,
                }}>Format link tidak valid.</Text>
            }
        </View>

        <TouchableOpacity
            style={{
                backgroundColor: verification.valid === true ? '#39A5E1' : '#BDBDBD',
                justifyContent: 'center',
                alignItems: 'center',
                paddingVertical: 12,
            }}
            onPress={() => submitVerification(verification.link)}
            disabled={!verification.valid || isVerified} // Disable button if verified
        >
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>Verifikasi Laporan</Text>
        </TouchableOpacity>
    </View>
}

/**
 * @param {{
 * post: ForumPostExtra,
 * posterProfilePicUrl?: string | null,
 * posterIsActiveSubscriber?: boolean,
 * isPostMine?: boolean,
 * canVote?: boolean,
 * totalComments?: number,
 * squareAspectRatio?: boolean,
 * isJournalist?: boolean,
 * onShareButtonPressed: (post: ForumPostExtra) => void,
 * onDownvotePressed?: (post: ForumPostExtra) => void,
 * onUpvotePressed?: (post: ForumPostExtra) => void,
 * onDeletePostConfirm?: (post: ForumPostExtra) => void,
 * onCommentButtonPressed?: (post: ForumPostExtra) => void,
 * onReportButtonPressed?: (post: ForumPostExtra) => void,
 * onVerifyReportPressed?: (post: ForumPostExtra, link: string) => void,
 * }} Props 
 */
const Card = ({
    post,
    posterProfilePicUrl = null,
    posterIsActiveSubscriber = false,
    isPostMine = false,
    canVote = false,
    totalComments = 0,
    squareAspectRatio = true,
    isJournalist = false,
    onShareButtonPressed,
    onDownvotePressed,
    onUpvotePressed,
    onDeletePostConfirm,
    onCommentButtonPressed,
    onReportButtonPressed,
    onVerifyReportPressed,
}) => {
    const handleCommentPress = useCallback(() => {
        if (onCommentButtonPressed) {
            onCommentButtonPressed(post);
        } else {
            console.warn('[Forum/components/Card] onCommentButtonPressed run on', post.id, ' but has no logic!');
        }
    }, [onCommentButtonPressed, post]);

    const handleSharePress = useCallback(() => {
        if (onShareButtonPressed) {
            onShareButtonPressed(post);
        } else {
            console.warn('[Forum/components/Card] onShareButtonPressed run on', post.id, ' but has no logic!');
        }
    }, [onShareButtonPressed, post]);

    const handleUpvotePress = useCallback(() => {
        if (onUpvotePressed) {
            onUpvotePressed(post);
        } else {
            console.warn('[Forum/components/Card] onUpvotePressed run on', post.id, ' but has no logic!');
        }
    }, [onUpvotePressed, post]);

    const handleDownvotePress = useCallback(() => {
        if (onDownvotePressed) {
            onDownvotePressed(post);
        } else {
            console.warn('[Forum/components/Card] onDownvotePressed run on', post.id, ' but has no logic!');
        }
    }, [onDownvotePressed, post]);

    const handleWarningPress = useCallback(() => {
        if (isPostMine) {
            if (onDeletePostConfirm) {
                onDeletePostConfirm(post);
            } else {
                console.warn('[Forum/components/Card] onDeletePostConfirm run on', post.id, ' but has no logic!');
            }
        } else {
            if (onReportButtonPressed) {
                onReportButtonPressed(post);
            } else {
                console.warn('[Forum/components/Card] onReportButtonPressed run on', post.id, ' but has no logic!');
            }
        }
    }, [isPostMine, onDeletePostConfirm, onReportButtonPressed, post]);

    const handleSubmitVerificationPress = useCallback(
        /** @param {string} link */
        link => {
            if (onVerifyReportPressed) {
                onVerifyReportPressed(post, link);
            } else {
                console.warn('[Forum/components/Card] onVerifyReportPressed run on', post.id, ' but has no logic!');
            }
        }, [onVerifyReportPressed, post])

    return <View style={[styles.cardContainer, post.type !== 'photo' && styles.cardContainerNonPhoto,]}>
        {post.type === 'photo' && post.image && <View style={styles.cardImage}>
            <ReportImage imageUri={post.image} squareAspectRatio={squareAspectRatio} onPress={onCommentButtonPressed ? handleCommentPress : undefined} />

            {post.verificationData?.isVerified ?
                <View style={[styles.verifiedTag]}>
                    <IcQuilPen width={12} height={12} fill="#FFFFFF" style={styles.verificationIcon} />
                    <Text style={styles.verificationText}>Diverifikasi Jurnalis</Text>
                </View>
                :
                <View style={styles.unverifiedTag}>
                    <IcQuilPen width={12} height={12} fill="#FFFFFF" style={styles.verificationIcon} />
                    <Text style={styles.verificationText}>Menunggu Verifikasi</Text>
                </View>}
        </View>}

        <View style={styles.userInformationContainer}>
            <View style={styles.userInformation}>
                <View style={styles.userProfile}>
                    <Image style={styles.profileImage} source={{ uri: posterProfilePicUrl || post.userPhoto }} />
                </View>

                <Text style={styles.userName}>{post.owner}</Text>

                {posterIsActiveSubscriber && <IcSubsBadge style={styles.badgeStyle} />}
                {post.isJournalist && <IcJournalist style={styles.badgeStyle} />}

                <Text style={styles.dash}>-</Text>

                <Text style={styles.userCreatedAt}>
                    {getTimeAgo(post.postDate)}
                </Text>
            </View>

            <View style={{ flex: 1 }} />

            <View style={styles.warningIcon}>
                <TouchableOpacity style={{ padding: 10 }} onPress={handleWarningPress}>
                    {isPostMine ? <IcTrash /> : <IcWarning />}
                </TouchableOpacity>
            </View>
        </View>

        <View style={styles.caption}>
            <Text style={styles.captionStyle}>{post.caption}</Text>
        </View>

        <View style={styles.cardFooter}>
            <TouchableOpacity style={[styles.voteStyle, !canVote && styles.disabledVoteStyle,]}
                disabled={!canVote}
                onPress={handleUpvotePress}>
                <IcUpvote />
                <Text style={styles.upvoteCount}>{Math.abs(post.upVote)}</Text>
            </TouchableOpacity>
            {/* <TouchableOpacity style={[styles.voteStyle, !canVote && styles.disabledVoteStyle,]}
                disabled={!canVote}
                onPress={handleDownvotePress}>
                <IcDownvote />
                <Text style={styles.upvoteCount}>{Math.abs(post.downVote)}</Text>
            </TouchableOpacity> */}

            <View style={{ flex: 1 }} />

            <TouchableOpacity style={styles.commentStyle} onPress={handleCommentPress}>
                <IcComments />
                <Text style={styles.commentTextStyle}>Komentar</Text>

                <Text style={styles.totalComment}>
                    ({totalComments})
                </Text>
            </TouchableOpacity>

            <View style={{ flex: 1 }} />

            <TouchableOpacity style={{ elevation: 4, borderRadius: 99, }} onPress={handleSharePress}>
                <IcShare />
            </TouchableOpacity>
        </View>
        {!post.verificationData?.isVerified && isJournalist && !isPostMine && <VerificationWidget
            isVerified={post.verificationData?.isVerified ?? false}
            submitVerification={handleSubmitVerificationPress}
        />}
    </View>;
}

const MemoizedCard = memo(Card);

export default MemoizedCard;

const styles = StyleSheet.create({
    cardContainer: {
        minHeight: 350,
        backgroundColor: '#FFFFFF',
        marginTop: 15,
        elevation: 3,
        marginHorizontal: 15,
        overflow: 'hidden',
        borderRadius: 16,
    },
    cardContainerNonPhoto: {
        minHeight: 160,
    },
    cardImage: {
        marginTop: 10,
        marginHorizontal: 6,
    },
    userInformationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 14,
        marginHorizontal: 12,
    },
    userInformation: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userProfile: {
        borderRadius: 30,
    },
    profileImage: {
        width: 32,
        height: 32,
        borderRadius: 30,
    },
    userName: {
        fontSize: 14,
        color: 'black',
        fontWeight: 'bold',
        marginLeft: 8,
        maxWidth: 134,
    },
    dash: {
        marginLeft: 5,
    },
    userCreatedAt: {
        color: 'black',
        fontSize: 12,
        marginLeft: 4,
    },
    warningIcon: {
        flexDirection: 'row',
    },
    caption: {
        marginHorizontal: 12,
        marginTop: 15,
    },
    captionStyle: {
        color: 'black',
        fontSize: 13,
        lineHeight: 17,
    },
    cardFooter: {
        flexDirection: 'row',
        marginTop: 18,
        alignItems: 'center',
        marginHorizontal: 12,
        marginBottom: 8,
    },
    voteStyle: {
        flexDirection: 'row',
        width: 60,
        height: 30,
        borderWidth: 1,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        borderColor: '#39A5E1',
        marginRight: 8,
    },
    disabledVoteStyle: {
        borderColor: '#D3D3D3',
    },
    upvoteCount: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#39A5E1',
        marginLeft: 5,
    },
    commentStyle: {
        width: 132,
        height: 30,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 4,
        borderColor: '#39A5E1',
    },
    commentTextStyle: {
        color: '#39A5E1',
        marginHorizontal: 8,
    },
    totalComment: {
        color: '#39A5E1',
    },
    badgeStyle: {
        marginLeft: 8,
    },
    unverifiedTag: {
        position: 'absolute',
        top: 8,
        left: 8,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#8e8e8eff',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        zIndex: 1,
    },
    verifiedTag: {
        position: 'absolute',
        top: 8,
        left: 8,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0288d1ff',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        zIndex: 1,
        elevation: 3,
    },
    verificationIcon: {
        marginRight: 5,
    },
    verificationText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '600',
    }
});