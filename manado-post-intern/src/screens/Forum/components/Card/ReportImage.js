// @ts-check
import { useEffect, useState } from "react"
import { Image, TouchableOpacity } from "react-native"

/**
 * @typedef {object} Param
 * @property {string} imageUri 
 * The URI of the image to be displayed.
 * @property {boolean} squareAspectRatio 
 * Setting it to true will skip the aspectRatio
 * calculation and make the image cropped to a
 * square
 * 
 * this is for optimization purposes, we use
 * it to avoid calculating aspect ratio when
 * we're rendering many instances of the card
 * @property {() => void} [onPress]
 * Function to be called when the image is pressed.
 */

/** @param {Param} Param */
const ReportImage = ({ imageUri, squareAspectRatio = false, onPress }) => {
    const [aspectRatio, setAspectRatio] = useState(1);

    useEffect(() => {
        if (squareAspectRatio)
            return;

        Image.getSize(imageUri, (w, h) => {
            const aR = w / h;

            //if the image is too tall,
            //we'll just make it square
            setAspectRatio(aR < 0.4 ? 1 : aR)
        }, fail => { })
    }, [])

    return <TouchableOpacity disabled={!onPress} onPress={() => onPress && onPress()}>
        <Image
            style={{ width: '100%', aspectRatio, resizeMode: 'cover', borderRadius: 8 }}
            source={{ uri: imageUri }}
        />
    </TouchableOpacity>
}

export default ReportImage