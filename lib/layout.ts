export const MAX_APP_WIDTH = 500;

import { Dimensions, useWindowDimensions } from "react-native";

const toPhoneFrame = ({ width, height }: { width: number, height: number }) =>({
  height,
  width: width <= MAX_APP_WIDTH ? width : Math.min(width, height * 9/19.5), 
});
export const getPhoneFrame = () => toPhoneFrame(Dimensions.get("window"));
//to ensure rotation on tablet allows rerendering
export const usePhoneFrame = () => toPhoneFrame(useWindowDimensions());