// @ts-check
/* eslint-disable prettier/prettier */
/* eslint-disable prettier/prettier */
/* eslint-disable no-unused-vars */
/* eslint-disable prettier/prettier */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-shadow */
/* eslint-disable react-native/no-inline-styles */
import auth from '@react-native-firebase/auth';
import database from '@react-native-firebase/database';
import axios from "axios";
import { useContext, useEffect, useState } from "react";
import { Alert, Image, ScrollView, Text, View } from "react-native";
import { search } from "../../api";
import { IMGXpresiParty2, theme } from "../../assets";
import { Gap } from "../../components";
import { AuthContext } from "../../context/AuthContext";
import { TokenContext } from "../../context/TokenContext";
import { BannerAds, InformationCard, RelatedNewsListItem, TopBar } from "./components";
import CardCompetition from "./components/CardCompetitions";

/** @typedef {import("../../routes").RoutesParam} RoutesParam */
/** @typedef {import('../../api').NewsArticle} NewsArticle */
/** @typedef {import("../Search").MPSearchArticleResponse} MPSearchArticleResponse */

/** 
 * @typedef {{
 *  active: boolean,
 *  content: string,
 *  link: string,
 * }} InformationDataElem
 */

/**
 * @typedef {{
 *  data: {[key: string]: InformationDataElem},
 *  infoDataVersion: number
 * }} InformationData
 */

/**
 * @typedef {{
 *  image: string,
 *  textColor: string
 * }} CompetitionCardStyling
 */

/**
 * @typedef {{
 *  [competition: string]: CompetitionCardStyling
 * }} CompetitionCardStylings
 */

/** 
 * @typedef {{
 *  activeTableName: string,
 *  adsBanner: {[key: string]: {
 *      active: boolean,
 *      imageUrl: string,
 *      onPressUrl: string,
 *  }},
 *  adsCarouselSpeed: number,
 *  competitionsCard: {
 *      competitions: CompetitionCardStylings,
 *      registerButton: {
 *          closedButtonColor: string,
 *          closedButtonTextColor: string,
 *          daftarButtonColor: string,
 *          daftarButtonTextColor: string,
 *          editFormulirButtonColor: string,
 *          editFormulirTextColor: string,
 *      },
 *  },
 *  eventBannerImageUrl: string,
 *  formSubmissionStatus: {[key: string]: number},
 *  homeBannerImageUrl: string,
 *  informationCard: {
 *      headerBgColor: string,
 *      headerTextColor: string,
 *  },
 *  informationData: InformationData
 *  isAllFormsActive: true,
 *  isDevelopmentMode: true,
 *  supportedAppVersion: Array<string>
 * }} WarbiasaLeagueConfig
 * */

/** @type {{[key: string]: string}} */
const eventTypeMapping = {
    'pelajar': 'Tingkat Pelajar',
    'umum': 'Tingkat Mahasiswa/Umum',
    'kota': 'Tingkat Kota',
    'dance': 'Kompetisi Dance',
    'cosplay': 'Kompetisi Cosplay',
}

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'WarbiasaLeague'>} Param */
const WarbiasaLeague = ({ navigation, route }) => {
    const { token } = useContext(TokenContext);
    const { mpUser } = useContext(AuthContext);
    const [warbiasaLeagueRelatedNews, setWarbiasaLeagueRelatedNews] = useState(/** @type {NewsArticle[]} */([]));
    const [warbiasaLeagueConfig, setWarbiasaLeagueConfig] = useState(/** @type {WarbiasaLeagueConfig | null} */(null));
    const [currUsrSubmittedEvtForm, setCurrUsrSubmittedEvtForm] = useState(/** @type {{[key:string]: string[]} | null} */(null))
    const currentUser = auth().currentUser;
    const user = {
        id: currentUser?.uid,
        fullName: mpUser?.fullName || currentUser?.displayName,
        profilePicUrl: mpUser?.photo || currentUser?.photoURL,
        phoneNumber: mpUser?.phoneNumber || currentUser?.phoneNumber
    }
    const [competitionData, setCompetitionData] = useState(
        /** @type {{imageSource: string | number, title: string, titleColor: string, eventType: string, isSubmissionOpen: boolean, hasRegistered: boolean}[]} */([])
    )

    /** 
     * @param {{
     *  eventType: string, 
     *  registerFormTitle: string,
     *  user: {
     *      id: string | undefined,
     *      fullName: string | null | undefined,
     *      profilePicUrl: string | null | undefined,
     *      phoneNumber: string | null | undefined,
     *  }
     * }} eventType 
     */
    const onDaftarPressed = async ({ eventType, registerFormTitle, user }) => {
        console.log('[WarbiasaLeague] onDaftarPressed: runs with eventType:', eventType);

        if (!warbiasaLeagueConfig)
            return console.log('[WarbiasaLeague] onDaftarPressed: can\'t get current event config! aborting')

        const submitterLocationRef = database().ref(`/warbiasaLeague/submitterTables/${warbiasaLeagueConfig.activeTableName}/${user.id}/${eventType}`)
        const submitterLocation = await submitterLocationRef.once('value');

        if (submitterLocation.exists()) {
            Alert.alert(
                "Info!",
                `Anda sudah mendaftar di event ini!${(warbiasaLeagueConfig.isDevelopmentMode ? '\n\n' +
                    'Anda bisa \'paksa daftar\' dalam development mode ' +
                    'tapi ini akan menimpa data pendaftaran anda sebelumnya ' +
                    'di event ini!' : '')}`,

                [
                    warbiasaLeagueConfig.isDevelopmentMode && {
                        text: "Paksa Daftar [DEV]",
                        onPress: _ => navigation.navigate('WarbiasaLeagueRegisterForm', { eventType, formTitle: registerFormTitle, warbiasaLeagueConfig: warbiasaLeagueConfig, user, isEditing: false })
                    },
                    {
                        text: "OK",
                        onPress: _ => { }
                    }
                ]
            )
            return;
        }

        navigation.navigate('WarbiasaLeagueRegisterForm', { eventType, formTitle: registerFormTitle, warbiasaLeagueConfig, user, isEditing: false });
    };

    /** 
     * @param {{
     *  eventType: string,
     *  formRegistrationId: string,
     *  registerFormTitle: string,
     *  user: {
     *      id: string | undefined,
     *      fullName: string | null | undefined,
     *      profilePicUrl: string | null | undefined,
     *      phoneNumber: string | null | undefined,
     *  }
     * }} eventType 
     */
    const onEditPressed = async ({ eventType, formRegistrationId, registerFormTitle, user }) => {
        console.log('[WarbiasaLeague] onEditPressed: runs with eventType:', eventType);

        if (!warbiasaLeagueConfig)
            return console.log('[WarbiasaLeague] onEditPressed: can\'t get current event config! aborting')

        const submissionFormRef = database().ref(`/warbiasaLeague/submissionTables/${warbiasaLeagueConfig.activeTableName}/${eventType}/${formRegistrationId}`)
        const submissionFormSnapshot = await submissionFormRef.once('value');

        if (!submissionFormSnapshot.exists()) {
            console.warn('[WarbiasaLeague] onEditPressed: can\' t find the formData in Firebase! aborting navigation change!, id:', formRegistrationId)
            return;
        }

        /** @type {import("../../routes").SubmissionData} */
        const submissionFormData = submissionFormSnapshot.val();

        navigation.navigate(
            'WarbiasaLeagueRegisterForm',
            {
                eventType,
                formTitle: registerFormTitle,
                warbiasaLeagueConfig,
                user,
                isEditing: true,
                editingSubmissionData: submissionFormData,
            }
        );
    };

    const getWarbiasaLeagueConfig = async () => {
        console.log('[WarbiasaLeague] getWarbiasaLeagueConfig: running!');

        try {
            /** @type {WarbiasaLeagueConfig | null} */
            const data = (await database().ref('/warbiasaLeague/config').once('value')).val();

            if (!data)
                throw new Error("Can't get event config!");

            setWarbiasaLeagueConfig(data);
            return data;
        } catch (error) {
            if (!(error instanceof Error)) {
                console.error('[WarbiasaLeague] getWarbiasaLeagueConfig: unknown error:', error);
                return null;
            }

            console.error('[WarbiasaLeague] getWarbiasaLeagueConfig: error:', error.message);
            console.trace('[WarbiasaLeague] getWarbiasaLeagueConfig: error stacktrace:', error.stack);
            return null;
        }
    }

    const getWarbiasaLeagueRelatedNews = async () => {
        try {
            if (!token)
                throw new Error("Can't get news, no token data provided!");

            const resp = await axios.get(search, {
                headers: {
                    Accept: 'application/vnd.promedia+json; version=1.0',
                    Authorization: `Bearer ${token}`,
                },
                params: {
                    q: 'warbiasa',
                    page: 1,
                },
            }).then(r => /** @type {MPSearchArticleResponse} */(r.data));

            console.log('[WarbiasaLeague] getWarbiasaLeagueRelatedNews: response:', resp);

            setWarbiasaLeagueRelatedNews(resp.data.list.latest);
        } catch (error) {
            if (!(error instanceof Error)) {
                console.error('[WarbiasaLeague] getWarbiasaLeagueRelatedNews: unknown error:', error)
                return;
            }

            console.error('[WarbiasaLeague] getWarbiasaLeagueRelatedNews: error:', error.message)
            console.trace('[WarbiasaLeague] getWarbiasaLeagueRelatedNews: stack:', error.stack)
        }
    };

    /** @param {WarbiasaLeagueConfig} config */
    const getCurrentUserSubmittedEventsId = async (config) => {
        console.log('[WarbiasaLeague] getCurrentUserSubmittedEventsId: running!');

        try {
            const path = `/warbiasaLeague/submitterTables/${config.activeTableName}/${user.id}`
            /** @type {{[key: string]: string[]} | null} */
            const data = (await database().ref(path).once('value')).val();

            if (!data)
                return null;

            setCurrUsrSubmittedEvtForm(data)
            return data
        } catch (error) {
            if (!(error instanceof Error)) {
                console.error('[WarbiasaLeague] getCurrentUserSubmittedEventsId: unknown error:', error);
                return null;
            }

            console.error('[WarbiasaLeague] getCurrentUserSubmittedEventsId: error:', error.message);
            console.trace('[WarbiasaLeague] getCurrentUserSubmittedEventsId: error stacktrace:', error.stack);
            return null;
        }
    }

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            getWarbiasaLeagueConfig().then(async config => {
                if (!config) {
                    console.error('[WarbiasaLeague] main useEffect: failed to setup stuffs for Xpresi Party Event!!!')
                    return;
                }
                console.log('[WarbiasaLeague] main useEffect: successfully retrieved event config! continuing :)');

                const competitions = [
                    { title: 'Tingkat Pelajar', titleColor: '#FFFFFF', eventType: 'pelajar' },
                    { title: 'Tingkat Mahasiswa/Umum', titleColor: '#FFFFFF', eventType: 'umum' },
                    { title: 'Tingkat Kota', titleColor: '#FFFFFF', eventType: 'kota' },
                    { title: 'Kompetisi Dance', titleColor: '#FFFFFF', eventType: 'dance' },
                    { title: 'Kompetisi Cosplay', titleColor: '#FFFFFF', eventType: 'cosplay' },
                ]

                const submissionIds = await getCurrentUserSubmittedEventsId(config)

                const competitionsRemap = competitions.map(el => ({
                    ...el,
                    imageSource: config.competitionsCard.competitions[el.eventType].image,
                    titleColor: config.competitionsCard.competitions[el.eventType].textColor || el.titleColor,
                    isSubmissionOpen: config.formSubmissionStatus[el.eventType] === 1,
                    hasRegistered: submissionIds && (submissionIds[el.eventType] ? true : false) || false
                }))

                setCompetitionData(competitionsRemap)

                await getWarbiasaLeagueRelatedNews();
            })
        })

        return () => {
            unsubscribe()
        }
    }, [navigation])

    return (<View style={{ flex: 1 }}>
        {/* sticky top bar */}
        <TopBar {...{ navigation }} />

        {
            warbiasaLeagueConfig &&
            <ScrollView style={{ flex: 1 }}>
                {/* seperates the top bar from the upper most card */}
                <Gap height={25} />

                {/* xpresi party event card */}
                <View style={{
                    borderRadius: 16,
                    elevation: 8,
                    height: 140,
                    overflow: 'hidden',
                    marginHorizontal: 18,
                    backgroundColor: 'white',
                }}>
                    <Image source={warbiasaLeagueConfig ? { uri: warbiasaLeagueConfig.eventBannerImageUrl } : IMGXpresiParty2} style={{
                        height: '100%',
                        width: '100%',
                        resizeMode: 'cover'
                    }} />
                </View>

                <ScrollView horizontal style={{ marginVertical: 15 }} >
                    {/* adds a horizontal gap at the beginning of the carousel
                    to make it parallel to other element's left margin (18)
                    */}
                    <View style={{ width: 18 }} />

                    {competitionData.map((event, idx) => (
                        <CardCompetition
                            key={idx}
                            imageSource={event.imageSource}
                            title={event.title}
                            titleColor={event.titleColor}
                            buttonStyling={warbiasaLeagueConfig.competitionsCard.registerButton}
                            onPress={() => event.hasRegistered ?
                                onEditPressed({
                                    eventType: event.eventType,
                                    formRegistrationId: currUsrSubmittedEvtForm ? currUsrSubmittedEvtForm[event.eventType][0] : '',
                                    registerFormTitle: event.title,
                                    user
                                }) :
                                onDaftarPressed({
                                    eventType: event.eventType,
                                    registerFormTitle: event.title,
                                    user
                                })
                            }
                            isSubmissionOpen={event.isSubmissionOpen}
                            hasRegistered={event.hasRegistered}
                        />
                    ))}
                </ScrollView>

                {/* a card that shows the registration IDs of the events
                registered by the current user */}
                {currUsrSubmittedEvtForm && <><View style={{
                    borderRadius: 16,
                    elevation: 8,
                    overflow: 'hidden',
                    marginHorizontal: 18,
                    backgroundColor: 'white',
                }}>
                    <View style={{
                        backgroundColor: warbiasaLeagueConfig?.informationCard.headerBgColor || '#b7e2ff',
                        padding: 8,
                    }}>
                        <Text style={{
                            fontFamily: theme.fonts.inter.medium,
                            color: warbiasaLeagueConfig?.informationCard.headerTextColor || 'black',
                        }}>Informasi ID Pendaftaran Anda</Text>
                    </View>

                    {Object.keys(currUsrSubmittedEvtForm).map((el, idx) => (<View
                        key={idx}
                        style={{
                            flexDirection: 'row',
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: 'rgba(0, 0, 0, 0.125)',
                            overflow: 'hidden',
                            margin: 5,
                        }}>
                        <View style={{
                            backgroundColor: 'rgba(0, 0, 0, 0.125)',
                            flex: 1.35,
                            padding: 5,
                        }}>
                            <Text style={{
                                fontFamily: theme.fonts.inter.medium,
                                color: 'black',
                            }}>{eventTypeMapping[el]} :</Text>
                        </View>
                        <View style={{
                            flex: 1,
                            padding: 5,
                        }}>
                            <Text style={{
                                fontFamily: theme.fonts.inter.medium,
                                color: 'black',
                            }}>{currUsrSubmittedEvtForm[el]}</Text>
                        </View>
                    </View>
                    ))}
                </View>
                    <Gap height={25} />
                </>}

                {/* information card */}
                <InformationCard {...{ warbiasaLeagueConfig }} /> 

                {/* ads section */}
                {warbiasaLeagueConfig && <BannerAds
                    adsBanner={warbiasaLeagueConfig.adsBanner}
                    carouselSpeed={warbiasaLeagueConfig.adsCarouselSpeed}
                />}

                <Gap height={25} />

                {/* xpresi party related news */}
                <Text style={{
                    fontSize: 24,
                    color: theme.colors.MPGrey2,
                    fontWeight: '700',
                    marginLeft: 14,
                    marginBottom: 15,
                }}>Highlight Warbiasa League</Text>

                {warbiasaLeagueRelatedNews.map(el => <RelatedNewsListItem
                    key={el.id}
                    articleData={el}
                    onPress={() => navigation.navigate('Article', { articleId: el.id })}
                />)}
            </ScrollView>
        }
    </View>);
}

export default WarbiasaLeague