// components/RefreshWrapper.js

import React, {useState, useCallback} from 'react';
import {ScrollView, RefreshControl} from 'react-native';

const RefreshWrapper = ({onRefresh, children, style}) => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  }, [onRefresh]);

  return (
    <ScrollView
      contentContainerStyle={style}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }>
      {children}
    </ScrollView>
  );
};

export default RefreshWrapper;
