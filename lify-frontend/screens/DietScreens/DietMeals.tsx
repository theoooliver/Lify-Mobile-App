import React from "react";
import { View, Text, TextInput, Button, StyleSheet, TouchableOpacity, Modal } from "react-native";
import Icon from "react-native-vector-icons/AntDesign";

const DietMeals = ({ navigation }: { navigation: any }) => {

    return (
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.navigate("DietMain")}>
        <Icon name="leftsquareo" size={35} color="#3D8E33" />
      </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    backButton: {
        position: "absolute",
        top: 70,
        left: 30,
        zIndex: 1,
    },
});

export default DietMeals;