import { createContext, useContext } from 'react';
import {
  Text as RNText,
  TextInput as RNTextInput,
  StyleSheet,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';

import { fontFor, fonts } from '../theme';

const Nested = createContext(false);

/**
 * 앱 기본 글자. fontWeight에 맞는 IBM Plex 글꼴 파일을 고른다.
 * 안쪽 Text가 굵기를 따로 정하지 않으면 바깥 글꼴을 그대로 이어받는다.
 */
export function Text({ style, ref, ...rest }: TextProps & { ref?: React.Ref<RNText> }) {
  const nested = useContext(Nested);
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const inherit = nested && !flat?.fontWeight && !flat?.fontFamily;
  return (
    <Nested.Provider value>
      <RNText ref={ref} {...rest} style={inherit ? style : [style, fontFor(flat)]} />
    </Nested.Provider>
  );
}

export function TextInput({ style, ref, ...rest }: TextInputProps & { ref?: React.Ref<RNTextInput> }) {
  return <RNTextInput ref={ref} {...rest} style={[{ fontFamily: fonts.regular }, style]} />;
}
