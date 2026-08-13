// @ts-check
import { useEffect, useState } from "react"
import { Image } from "react-native"

/**
 * @typedef {object} Param
 * @property {string} imageUri 
 * The URI of the image to be displayed.
 */

/** @param {Param} Param */
const SelfAdjustingImage = ({ imageUri }) => {
    const [aspectRatio, setAspectRatio] = useState(0);

    useEffect(() => {
        Image.getSize(imageUri, (w, h) => setAspectRatio(w / h), fail => { })
    }, [imageUri])

    return (aspectRatio === 0 &&
        <></> ||
        <Image style={{ width: '100%', aspectRatio, resizeMode: 'cover' }} source={{ uri: imageUri }} />
    )
}

export default SelfAdjustingImage