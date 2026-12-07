
import { useEffect, useState } from 'react';

import {
  collection,
  onSnapshot,
  orderBy,
  query
} from 'firebase/firestore';

import {
  onAuthStateChanged
} from 'firebase/auth';

import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Chip,
  Divider,
  LinearProgress
} from '@mui/material';

import { db, auth } from '../firebase';

function Profile() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // ログイン状態を確認
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  // 質問一覧を取得
  useEffect(() => {
    const q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      setPosts(data);
    }, (error) => {
      console.error(error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 自分の投票履歴を取得
  useEffect(() => {
    if (!user) {
      setHistory([]);
      setLoading(false);
      return;
    }

    if (posts.length === 0) {
      setHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribers = [];
    const results = {};

    posts.forEach((post) => {
      const voteRef = collection(
        db,
        'posts',
        post.id,
        'votes'
      );

      const unsubscribe = onSnapshot(voteRef, (snapshot) => {
        const voteData = snapshot.docs.map((item) => item.data());

        const myVote = voteData.find(
          (vote) => vote.uid === user.uid
        );

        if (!myVote) {
          delete results[post.id];
        } else {
          const count = voteData.filter(
            (vote) => vote.option === myVote.option
          ).length;

          const total = voteData.length;
          const percentage = Math.round(count / total * 100);

          let point = 0;
          let status = '集計中';

          // 5票以上でポイントを計算
          if (total >= 5) {
            if (percentage >= 80) {
              point = 5;
            } else if (percentage >= 60) {
              point = 3;
            } else if (percentage >= 40) {
              point = 1;
            } else if (percentage >= 20) {
              point = -3;
            } else {
              point = -5;
            }

            status = percentage >= 50
              ? '多数派'
              : '少数派';
          }

          results[post.id] = {
            postId: post.id,
            question: post.question,
            option: myVote.option,
            total,
            percentage,
            point,
            status
          };
        }

        setHistory(Object.values(results));
        setLoading(false);
      }, (error) => {
        console.error(error);
        setLoading(false);
      });

      unsubscribers.push(unsubscribe);
    });

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [user, posts]);

  if (!user) {
    return (
      <Card>
        <CardContent>
          <Typography>
            プロフィールを見るにはログインしてください。
          </Typography>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return <Typography>読み込み中...</Typography>;
  }

  const scoredHistory = history.filter(
    (item) => item.total >= 5
  );

  const totalPoints = scoredHistory.reduce(
    (sum, item) => sum + item.point,
    0
  );

  const majorityCount = scoredHistory.filter(
    (item) => item.status === '多数派'
  ).length;

  const minorityCount = scoredHistory.filter(
    (item) => item.status === '少数派'
  ).length;

  const type = scoredHistory.length === 0
    ? '判定中'
    : totalPoints >= 0
      ? '凡人'
      : 'とがっている';

  return (
    <Stack spacing={3}>

      {/* プロフィール情報 */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h5" fontWeight="bold">
            マイページ
          </Typography>

          <Typography sx={{ mt: 2 }}>
            {user.displayName || 'ユーザー'}
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            {user.email}
          </Typography>

          <Divider sx={{ my: 2 }} />

          <Typography
            variant="body2"
            color="text.secondary"
          >
            あなたのタイプ
          </Typography>

          <Box sx={{ mt: 1 }}>
            <Chip
              label={type}
              color={type === '凡人' ? 'success' : 'secondary'}
              sx={{ fontSize: '1rem', p: 2 }}
            />
          </Box>

          <Typography
            variant="h3"
            fontWeight="bold"
            sx={{ mt: 2 }}
          >
            {totalPoints > 0 ? '+' : ''}{totalPoints}
            <Typography component="span" variant="body1">
              {' '}pt
            </Typography>
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
          >
            5票以上集まった質問の合計ポイント
          </Typography>
        </CardContent>
      </Card>

      {/* 投票の集計 */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight="bold">
            投票の記録
          </Typography>

          <Stack
            direction="row"
            justifyContent="space-between"
            sx={{ mt: 2 }}
          >
            <Box>
              <Typography variant="h4">
                {history.length}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                投票した数
              </Typography>
            </Box>

            <Box>
              <Typography variant="h4" color="success.main">
                {majorityCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                多数派
              </Typography>
            </Box>

            <Box>
              <Typography variant="h4" color="secondary.main">
                {minorityCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                少数派
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* 投票履歴 */}
      <Box>
        <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
          投票履歴
        </Typography>

        {history.length === 0 ? (
          <Typography color="text.secondary">
            まだ投票履歴がありません。
          </Typography>
        ) : (
          <Stack spacing={2}>
            {history.map((item) => (
              <Card key={item.postId} variant="outlined">
                <CardContent>
                  <Typography fontWeight="bold">
                    {item.question}
                  </Typography>

                  <Typography sx={{ mt: 1 }}>
                    あなたの回答：{item.option}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 1 }}
                  >
                    同じ選択肢を選んだ人：{item.percentage}%
                  </Typography>

                  <LinearProgress
                    variant="determinate"
                    value={item.percentage}
                    sx={{ mt: 1, height: 8, borderRadius: 5 }}
                  />

                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mt: 2 }}
                  >
                    <Chip
                      size="small"
                      label={item.status}
                      color={
                        item.status === '多数派'
                          ? 'success'
                          : item.status === '少数派'
                            ? 'secondary'
                            : 'default'
                      }
                    />

                    <Typography fontWeight="bold">
                      {item.total < 5
                        ? `あと${5 - item.total}票で判定`
                        : `${item.point > 0 ? '+' : ''}${item.point} pt`}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </Box>

    </Stack>
  );
}

export default Profile;
