
import { useEffect, useState } from 'react';

import {
  collection,
  onSnapshot,
  orderBy,
  query,
  doc,
  setDoc,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';

import {
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  LinearProgress,
  Box,
  TextField,
  Divider
} from '@mui/material';

import { db, auth } from '../firebase';

function PostList() {
  const [posts, setPosts] = useState([]);
  const [votes, setVotes] = useState({});
  const [myVotes, setMyVotes] = useState({});
  const [likes, setLikes] = useState({});
  const [myLikes, setMyLikes] = useState({});
  const [comments, setComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const postData = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      setPosts(postData);
      setLoading(false);
    }, (error) => {
      console.error(error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribers = [];

    posts.forEach((post) => {
      const voteRef = collection(db, 'posts', post.id, 'votes');

      const unsubscribeVotes = onSnapshot(voteRef, (snapshot) => {
        const voteData = snapshot.docs.map((item) => item.data());

        const countA = voteData.filter(
          (vote) => vote.option === post.optionA
        ).length;

        const countB = voteData.filter(
          (vote) => vote.option === post.optionB
        ).length;

        setVotes((prev) => ({
          ...prev,
          [post.id]: {
            countA,
            countB,
            total: voteData.length
          }
        }));

        const myVote = voteData.find(
          (vote) => vote.uid === auth.currentUser?.uid
        );

        setMyVotes((prev) => ({
          ...prev,
          [post.id]: myVote?.option || null
        }));
      });

      unsubscribers.push(unsubscribeVotes);

      const likeRef = collection(db, 'posts', post.id, 'likes');

      const unsubscribeLikes = onSnapshot(likeRef, (snapshot) => {
        const likeData = snapshot.docs.map((item) => item.data());

        setLikes((prev) => ({
          ...prev,
          [post.id]: likeData.length
        }));

        const liked = likeData.some(
          (like) => like.uid === auth.currentUser?.uid
        );

        setMyLikes((prev) => ({
          ...prev,
          [post.id]: liked
        }));
      });

      unsubscribers.push(unsubscribeLikes);

      const commentRef = query(
        collection(db, 'posts', post.id, 'comments'),
        orderBy('createdAt', 'asc')
      );

      const unsubscribeComments = onSnapshot(commentRef, (snapshot) => {
        const commentData = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data()
        }));

        setComments((prev) => ({
          ...prev,
          [post.id]: commentData
        }));
      });

      unsubscribers.push(unsubscribeComments);
    });

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [posts]);

  const handleVote = async (post, option) => {
    if (!auth.currentUser) {
      alert('投票するにはログインしてください');
      return;
    }

    if (myVotes[post.id]) {
      alert('この質問にはすでに投票しています');
      return;
    }

    try {
      const voteRef = doc(
        db,
        'posts',
        post.id,
        'votes',
        auth.currentUser.uid
      );

      await setDoc(voteRef, {
        uid: auth.currentUser.uid,
        option: option,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error(error);
      alert('投票できませんでした');
    }
  };

  const handleLike = async (post) => {
    if (!auth.currentUser) {
      alert('いいねするにはログインしてください');
      return;
    }

    if (myLikes[post.id]) {
      alert('すでにいいねしています');
      return;
    }

    try {
      const likeRef = doc(
        db,
        'posts',
        post.id,
        'likes',
        auth.currentUser.uid
      );

      await setDoc(likeRef, {
        uid: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error(error);
      alert('いいねできませんでした');
    }
  };

  const handleComment = async (post) => {
    if (!auth.currentUser) {
      alert('コメントするにはログインしてください');
      return;
    }

    const text = (commentInputs[post.id] || '').trim();

    if (!text) {
      alert('コメントを入力してください');
      return;
    }

    try {
      await addDoc(
        collection(db, 'posts', post.id, 'comments'),
        {
          text: text,
          name: auth.currentUser.displayName || 'ユーザー',
          uid: auth.currentUser.uid,
          createdAt: serverTimestamp()
        }
      );

      setCommentInputs((prev) => ({
        ...prev,
        [post.id]: ''
      }));
    } catch (error) {
      console.error(error);
      alert('コメントできませんでした');
    }
  };

  if (loading) {
    return <Typography>読み込み中...</Typography>;
  }

  if (posts.length === 0) {
    return <Typography color="text.secondary">
      まだ質問はありません。
    </Typography>;
  }

  return (
    <Stack spacing={2}>
      {posts.map((post) => {
        const result = votes[post.id] || {
          countA: 0,
          countB: 0,
          total: 0
        };

        const percentA = result.total
          ? Math.round(result.countA / result.total * 100)
          : 0;

        const percentB = result.total
          ? Math.round(result.countB / result.total * 100)
          : 0;

        const voted = !!myVotes[post.id];

        return (
          <Card key={post.id} variant="outlined">
            <CardContent>
              <Typography variant="h6" fontWeight="bold">
                {post.question}
              </Typography>

              <Stack spacing={1} sx={{ mt: 2 }}>
                <Button
                  variant={myVotes[post.id] === post.optionA ? 'contained' : 'outlined'}
                  onClick={() => handleVote(post, post.optionA)}
                  disabled={voted}
                  fullWidth
                >
                  ① {post.optionA}
                </Button>

                <Button
                  variant={myVotes[post.id] === post.optionB ? 'contained' : 'outlined'}
                  onClick={() => handleVote(post, post.optionB)}
                  disabled={voted}
                  fullWidth
                >
                  ② {post.optionB}
                </Button>
              </Stack>

              {voted && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    投票結果
                  </Typography>

                  <Typography variant="body2">
                    ① {post.optionA}：{result.countA}票（{percentA}%）
                  </Typography>

                  <LinearProgress
                    variant="determinate"
                    value={percentA}
                    sx={{ mb: 1, height: 8, borderRadius: 5 }}
                  />

                  <Typography variant="body2">
                    ② {post.optionB}：{result.countB}票（{percentB}%）
                  </Typography>

                  <LinearProgress
                    variant="determinate"
                    value={percentB}
                    sx={{ height: 8, borderRadius: 5 }}
                  />

                  <Typography variant="caption" color="text.secondary">
                    合計 {result.total}票
                  </Typography>
                </Box>
              )}

              {!voted && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', mt: 2 }}
                >
                  どちらかを選んで投票しよう！
                </Typography>
              )}

              <Box sx={{ mt: 2 }}>
                <Button
                  variant={myLikes[post.id] ? 'contained' : 'outlined'}
                  color="secondary"
                  onClick={() => handleLike(post)}
                  disabled={myLikes[post.id]}
                >
                  ♥ いいね {likes[post.id] || 0}
                </Button>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* コメント一覧 */}
              <Typography variant="subtitle1" fontWeight="bold">
                コメント
              </Typography>

              <Stack spacing={1} sx={{ mt: 1 }}>
                {(comments[post.id] || []).map((comment) => (
                  <Box key={comment.id} sx={{ p: 1, bgcolor: 'action.hover', borderRadius: 1 }}>
                    <Typography variant="body2">
                      {comment.text}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {comment.name}
                    </Typography>
                  </Box>
                ))}

                {(comments[post.id] || []).length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    まだコメントはありません。
                  </Typography>
                )}
              </Stack>

              {/* コメント入力 */}
              <Stack spacing={1} sx={{ mt: 2 }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="コメントを入力..."
                  value={commentInputs[post.id] || ''}
                  onChange={(e) =>
                    setCommentInputs((prev) => ({
                      ...prev,
                      [post.id]: e.target.value
                    }))
                  }
                />

                <Button
                  variant="contained"
                  onClick={() => handleComment(post)}
                >
                  コメントする
                </Button>
              </Stack>

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'block', mt: 2 }}
              >
                投稿者：{post.name}
              </Typography>
            </CardContent>
          </Card>
        );
      })}
    </Stack>
  );
}

export default PostList;
