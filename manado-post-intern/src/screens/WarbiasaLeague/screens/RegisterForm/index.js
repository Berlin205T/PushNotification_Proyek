// @ts-check
/* eslint-disable prettier/prettier */
/* eslint-disable prettier/prettier */
/* eslint-disable no-unused-vars */
/* eslint-disable prettier/prettier */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-shadow */
/* eslint-disable react-native/no-inline-styles */
import { BottomSheetModal, BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import database from '@react-native-firebase/database';
import storage from '@react-native-firebase/storage';
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, Easing, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { IMGSpinner, theme } from "../../../../assets";
import { TextInter } from "../../../../components";
import { deepGetPhotoUrls, deepSetPhotoUrls, generateRandomAlphanumeric, nameIntoInitialsThreeCharacters } from "../../../../utils";
import { IcBackLightBlue } from "../../../Forum/assets";
import PelajarForm from "../../forms/PelajarForm";
import MahasiswaForm from "../../forms/MahasiswaForm";
import KotaForm from "../../forms/KotaForm";
import CosplayForm from "../../forms/CosplayForm";
import DanceForm from "../../forms/DanceForm";
/** @typedef {import("../../../../routes").RoutesParam} RoutesParam */

/**
 *  @typedef {{
 *      namaLengkap: string,
 *      tipeOs: string,
 *      jenisKelamin: 'Laki-laki' | 'Perempuan' | '',
 *      tempatTanggalLahir: string,
 *      kelas: number,
 *      nomorWhatsapp: string,
 *      instagram: string,
 *      akteOrKkPhotoUrl: string,
 *      karPelOrSkBersekolahPhotoUrl: string,
 *  }} SubFormTypePelajar
 * 
 * untuk PelajarFormRecord
 */

/**
 *  @typedef {{
 *      namaLengkap: string,
 *      tipeOs: string,
 *      jenisKelamin: 'Laki-laki' | 'Perempuan' | '',
 *      tempatTanggalLahir: string,
 *      nomorWhatsapp: string,
 *      instagram: string,
 *      ktpPhotoUrl: string,
 *  }} SubFormTypeUmum
 * 
 * untuk UmumFormRecord
 */

/**
 *  @typedef {{
 *      namaLengkap: string,
 *      tipeOs: string,
 *      jenisKelamin: 'Laki-laki' | 'Perempuan' | '',
 *      tempatTanggalLahir: string,
 *      nomorWhatsapp: string,
 *      instagram: string,
 *      ktpPhotoUrl: string,
 *  }} SubFormTypeKota
 * 
 * untuk KotaFormRecord
 */

/**
 *  @typedef {{
 *      namaLengkap: string,
 *      jenisKelamin: 'Laki-laki' | 'Perempuan' | '',
 *      tempatTanggalLahir: string,
 *      kelas: number,
 *      nomorWhatsapp: string,
 *      instagram: string,
 *      akteOrKkPhotoUrl: string,
 *      karPelOrSkBersekolahPhotoUrl: string,
 *  }} SubFormTypeDance
 * 
 * untuk DanceFormRecord
 */

/**
 * @typedef {{
 *  sekolah: string,
 *  namaTim: string,
 *  anggotaTim: SubFormTypePelajar[]
 * }} PelajarFormRecord
 */

/**
 * @typedef {{
 *  namaTim: string,
 *  anggotaTim: SubFormTypeUmum[]
 * }} UmumFormRecord
 */

/**
 * @typedef {{
 *  kota: string,
 *  namaTim: string,
 *  anggotaTim: SubFormTypeKota[]
 * }} KotaFormRecord
 */

/**
 * @typedef {{
 *  sekolah: string,
 *  namaTim: string,
 *  guruPendamping: string,
 *  linkVideoPerformanceDance: string,
 *  anggotaTim: SubFormTypeDance[]
 * }} DanceFormRecord
 */

/**
 * @typedef {{
 *  namaLengkap: string,
 *  jenisKelamin: 'Laki-laki' | 'Perempuan',
 *  tempatTanggalLahir: string,
 *  nomorWhatsapp: string,
 *  instagram: string,
 *  karakterApaYangDiCosplay?: string,
 *  karakterDariSeriesApa?: string,
 *  fotoReferensiKarakterPhotoUrl?: string,
 *  fotoCosplayerPhotoUrl: string,
 * }} CosplayFormRecord
 */

/** @type {{[key: string]: string}} */
const idForEventFormMapping = {
    // 'journalist': 'J',
    // 'band': 'B',
    // 'modeling': 'M',
    // 'workspace': 'WS',
    // 'englishSpeech': 'ES',
    // 'wardeka': 'WDK',
    // 'xyz': 'XYZ',
    'pelajar': 'PLJ',
    'umum': 'UMM',
    'kota': 'KTA',
    'dance': 'DNC',
    'cosplay': 'CSP',
}

/** @param {{onComplete: (r: any) => void, onFail: (r: any) => void}} Props */
const DummySheetContent = ({ onComplete, onFail }) => {
    return (<View style={{ justifyContent: 'center', alignItems: 'center', flex: 1 }}>
        <TouchableOpacity style={{
            paddingVertical: 25,
            paddingHorizontal: 50,
            borderRadius: 8,
            backgroundColor: 'black',
        }} onPress={() => onComplete(null)}>
            <Text style={{ color: 'white' }}>Exit</Text>
        </TouchableOpacity>
    </View>)
}

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'WarbiasaLeagueRegisterForm'>} Param */
const WarbiasaLeagueRegisterForm = ({ navigation, route }) => {
    const { eventType, formTitle, warbiasaLeagueConfig, user, isEditing, editingSubmissionData } = route.params;
    const [canSubmit, setCanSubmit] = useState(false);
    const [isBottomSheetVisible, setIsBottomSheetVisible] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    /** @type {React.RefObject<import("@gorhom/bottom-sheet/lib/typescript/types").BottomSheetModalMethods>} */
    const bottomSheetModalRef = useRef(null);
    const [BottomSheetContent, setBottomSheetContent] = useState(<DummySheetContent
        onComplete={_ => { bottomSheetModalRef.current?.close() }}
        onFail={_ => console.log('dummy on fail')}
    />)

    const snapPoints = useMemo(() => ['75%'], []);

    const showBottomSheet = () => {
        bottomSheetModalRef.current?.present()
        setIsBottomSheetVisible(true)
    }

    const hideBottomSheet = () => bottomSheetModalRef.current?.close()

    let spinnerVal = new Animated.Value(0);
    const spin = spinnerVal.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg']
    })

    /** 
     * @param {{[key: string]: any}} formData 
     * @param {string} id 
     */
    const handleImageUploads = async (formData, id) => {
        /** @type {{[key: string]: any}} */
        const formDataCopy = JSON.parse(JSON.stringify(formData))

        console.log('[WarbiasaLeague/RegisterForm] handleImageUploads: deepGetPhotoUrls result: ', deepGetPhotoUrls(formDataCopy, null, null))
        const formKeysAndUrls = deepGetPhotoUrls(formDataCopy, null, null)
            //this could be an edited form data, means that some picture
            //has been uploaded but wasn't swapped with new ones, this usually
            //starts with http
            .filter(keyAndUrl => !keyAndUrl.value.startsWith('http') && keyAndUrl.value.length > 0)
        console.log('[WarbiasaLeague/RegisterForm] handleImageUploads: deepGetPhotoUrls result after filter: ', formKeysAndUrls)

        await Promise.all(formKeysAndUrls.map(async keyAndUrl => {
            const imageRef = storage().ref(`images/warbiasaLeague/submittedImages/${id}-${generateRandomAlphanumeric(8)}`)

            try {
                await imageRef.putFile(keyAndUrl.value)

                const imageUrl = await imageRef.getDownloadURL()

                deepSetPhotoUrls(imageUrl, keyAndUrl.path, formDataCopy)
                return
            } catch (error) {
                if (!(error instanceof Error)) {
                    console.error('[WarbiasaLeague/RegisterForm] handleImageUploads: unknown error', String(error))

                    Alert.alert("Error!", "Gagal mengupload gambar!")
                    throw new Error(`handleImageUploads: unknown error: ${String(error)}`)
                }

                console.error(`handleImageUploads: error: ${error.message} \nstacktrace: ${error.stack}`)
                Alert.alert("Error!", "Gagal mengupload gambar!")
                throw new Error(`handleImageUploads: error: ${error.message} \nstacktrace: ${error.stack}`)
            }
        }))

        return formDataCopy
    }

    /** 
     * @param {{[key: string]: any}} formData 
     * @param {string} eventType
     * @param {import("../../../../routes").SubmissionData | undefined} editedForm
     */
    const handleSaveForm = async (formData, eventType, editedForm) => {
        console.log('[WarbiasaLeague/RegisterForm] handleSaveFrom: running! eventType:', eventType, ' form data:', formData)
        setIsLoading(true)

        if (!warbiasaLeagueConfig.isAllFormsActive) {
            setIsLoading(false)
            return Alert.alert("Info!", "Mohon maaf, penyerahan formulir sedang ditutup 🙏")
        }

        const submissionLocation = warbiasaLeagueConfig.activeTableName

        if (!submissionLocation || submissionLocation.length < 1) {
            setIsLoading(false)
            console.error(`[WarbiasaLeague/RegisterForm] Invalid form submit location! = "${submissionLocation}"`)
            return
        }

        try {
            //first we save the form
            const nameInitials = nameIntoInitialsThreeCharacters(user.fullName || generateRandomAlphanumeric())
            const salt = generateRandomAlphanumeric()
            const id = editedForm ? editedForm.id : `${idForEventFormMapping[eventType]}-${nameInitials}-${salt}`
            const path = `/warbiasaLeague/submissionTables/${submissionLocation}/${eventType}/${id}`
            const submitLocationRef = database().ref(path)

            //image uploads if form requires
            const formDataCopy = await handleImageUploads(formData, id)

            const currentDate = new Date().toISOString()

            await submitLocationRef.set(!editedForm ?
                {
                    id,
                    submitter: user,
                    eventType,
                    formData: formDataCopy,
                    createDate: currentDate,
                    modifyDate: '',
                    status: 'active' // 'active' | 'deleted'
                } :
                { ...editedForm, formData: formDataCopy, modifyDate: currentDate }
            )

            //next we also save the fact that this user has submitted a form for this event type
            //so that next time if we want to pull the information on which event this user has
            //registered on, we don't need to pull the large submissionForms table and do a Array.filter,
            //we can just do a .exist() check on the specific path based on userId and the eventType

            if (!editedForm) {
                //only happen when saving a new form, not after editing existing ones
                const submitterLocationRef = database().ref(`/warbiasaLeague/submitterTables/${submissionLocation}/${user.id}`)
                const submitterLocation = await submitterLocationRef.once('value')

                if (submitterLocation.exists()) {
                    /** @type {{[key: string]: string[]}} */
                    const submittedEvents = await submitterLocation.val();

                    if (submittedEvents[eventType]) {
                        const existingIdIndex = submittedEvents[eventType].indexOf(id)

                        if (existingIdIndex !== -1) {
                            submittedEvents[eventType][existingIdIndex] = id
                        } else {
                            submittedEvents[eventType].push(id)
                        }
                    } else {
                        submittedEvents[eventType] = [id]
                    }

                    await submitterLocationRef.update(submittedEvents)
                } else {
                    let submittedEvents = /** @type {{[key: string]: string[]}}*/ ({})
                    submittedEvents[eventType] = [id]

                    await submitterLocationRef.set(submittedEvents)
                }
            }

            setIsLoading(false)
            Alert.alert(`Formulir berhasil ${(!editedForm ? 'dikirim' : 'diupdate')}!`)
            navigation.goBack()
        } catch (error) {
            if (!(error instanceof Error)) {
                setIsLoading(false)
                console.error('[WarbiasaLeague/RegisterForm] failed to submit form! unknown error:', error)
                return
            }

            setIsLoading(false)
            console.error('[WarbiasaLeague/RegisterForm] failed to submit form! error:', error.message, 'stack:', error.stack)
            return
        }
    };

    let Form = <View style={{ alignItems: 'center' }}>
        <Text style={{ color: 'black', marginVertical: 300 }}> Gagal memuat formulir! Tolong kembali dan coba lagi 🙏 </Text>
    </View>

    useEffect(() => {
        if (!isLoading)
            return spinnerVal.stopAnimation();

        Animated.loop(
            Animated.timing(
                spinnerVal,
                {
                    toValue: 1,
                    duration: 500,
                    easing: Easing.linear,
                    useNativeDriver: true
                }
            )
        ).start();
    }, [isLoading])

    switch (eventType) {
        case 'pelajar': {
            Form = <PelajarForm
                eventType={eventType}
                setModal={setBottomSheetContent}
                showModal={showBottomSheet}
                hideModal={hideBottomSheet}
                canSubmit={canSubmit}
                setCanSubmit={setCanSubmit}
                handleSaveForm={handleSaveForm}
                {...{ isEditing, editingSubmissionData }}
            />
            break;
        }
        case 'umum': {
            Form = <MahasiswaForm
                eventType={eventType}
                setModal={setBottomSheetContent}
                showModal={showBottomSheet}
                hideModal={hideBottomSheet}
                canSubmit={canSubmit}
                setCanSubmit={setCanSubmit}
                handleSaveForm={handleSaveForm}
                {...{ isEditing, editingSubmissionData }}
            />
            break;
        }
        case 'kota': {
            Form = <KotaForm
                eventType={eventType}
                setModal={setBottomSheetContent}
                showModal={showBottomSheet}
                hideModal={hideBottomSheet}
                canSubmit={canSubmit}
                setCanSubmit={setCanSubmit}
                handleSaveForm={handleSaveForm}
                {...{ isEditing, editingSubmissionData }}
            />
            break;
        }
        case 'cosplay': {
            Form = <CosplayForm
                eventType={eventType}
                setModal={setBottomSheetContent}
                showModal={showBottomSheet}
                hideModal={hideBottomSheet}
                canSubmit={canSubmit}
                setCanSubmit={setCanSubmit}
                handleSaveForm={handleSaveForm}
                {...{ isEditing, editingSubmissionData }}
            />
            break;
        }
        case 'dance': {
            Form = <DanceForm
                eventType={eventType}
                setModal={setBottomSheetContent}
                showModal={showBottomSheet}
                hideModal={hideBottomSheet}
                canSubmit={canSubmit}
                setCanSubmit={setCanSubmit}
                handleSaveForm={handleSaveForm}
                {...{ isEditing, editingSubmissionData }}
            />
            break;
        }
        default: { }
    }

    return (
        <BottomSheetModalProvider>
            <View style={{ backgroundColor: 'white', flex: 1 }}>
                {/* top bar */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 10 }}>
                    {/* we'll just make the back button trigger area big for now */}
                    <TouchableOpacity style={{ flex: 1, }} onPress={() => navigation.goBack()}>
                        <IcBackLightBlue />
                    </TouchableOpacity>

                    <TextInter style={{
                        fontFamily: theme.fonts.inter.semiBold,
                        color: '#6496C2',
                        fontSize: 22,
                    }}>{formTitle}</TextInter>

                    {/* balancing gap */}
                    <View style={{ flex: 1, }} />
                </View>

                <ScrollView>
                    {Form}
                </ScrollView>
            </View>

            {/* this is a blocker/cover that prevents user from pressing anything
            behind the bottom sheet if it's currently open */}
            <View style={{
                position: 'absolute',
                backgroundColor: 'rgba(0, 0, 0, 0.25)',
                height: '100%',
                width: '100%',
                pointerEvents: isBottomSheetVisible ? undefined : 'none',
                display: isBottomSheetVisible ? undefined : 'none'
            }} />

            <BottomSheetModal
                ref={bottomSheetModalRef}
                index={0}
                snapPoints={snapPoints}
                onChange={e => console.log(e)}
                enablePanDownToClose={false}
                handleComponent={null}
                onDismiss={() => setIsBottomSheetVisible(false)}
                android_keyboardInputMode="adjustResize"
                keyboardBlurBehavior="restore"
            >
                <View style={{ flex: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden' }}>
                    {BottomSheetContent}
                </View>
            </BottomSheetModal>

            <View style={{
                position: 'absolute',
                backgroundColor: 'rgba(0, 0, 0, 0.25)',
                height: '100%',
                width: '100%',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: isLoading ? undefined : 'none',
                display: isLoading ? undefined : 'none'
            }}>
                <Animated.Image source={IMGSpinner} style={{ transform: [{ rotate: spin }] }} />
            </View>
        </BottomSheetModalProvider >
    )
}

export default WarbiasaLeagueRegisterForm