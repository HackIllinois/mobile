import { StyleSheet, Text, View } from "react-native";
import * as Device from "expo-device";

//if open duo ask to close screen
export const isDuo = 
    Device.modelId === "iPhone19,4" ||
    /duo/i.test(`${Device.modelName} ${Device.isDevice ? "" : Device.deviceName}`);

export default function DuoNotice(){
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Close your phone to use HackIllinois</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#000"
    },
    text: {
        color: "#fff",
        fontSize: 20,
        textAlign: "center",
    }
});