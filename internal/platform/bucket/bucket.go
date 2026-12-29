package bucket

import (
	"bytes"
	"context"
	"errors"
	"io"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/aws/aws-sdk-go-v2/service/s3/types"
)

const (
	photos  = "photos"
	timeout = 10 * time.Second
)

var ErrMissing = errors.New("object not in the bucket")

type Config struct {
	Endpoint string
	Region   string
	KeyID    string
	Secret   string
	ReadOnly bool
}

type Bucket struct {
	client   *s3.Client
	readOnly bool
}

var FromEnv = sync.OnceValue(func() *Bucket {
	return New(Config{
		Endpoint: os.Getenv("AWS_ENDPOINT_URL_S3"),
		Region:   os.Getenv("AWS_REGION"),
		KeyID:    os.Getenv("AWS_ACCESS_KEY_ID"),
		Secret:   os.Getenv("AWS_SECRET_ACCESS_KEY"),
		// A preview may hold the credentials of production.
		ReadOnly: os.Getenv("VERCEL_ENV") == "preview",
	})
})

// New returns nil, which is a valid bucket that holds nothing, when storage is not set up.
func New(c Config) *Bucket {
	if c.Endpoint == "" || c.KeyID == "" || c.Secret == "" {
		return nil
	}
	return &Bucket{
		readOnly: c.ReadOnly,
		client: s3.New(s3.Options{
			BaseEndpoint:               aws.String(c.Endpoint),
			Region:                     c.Region,
			Credentials:                credentials.NewStaticCredentialsProvider(c.KeyID, c.Secret, ""),
			UsePathStyle:               true,
			RequestChecksumCalculation: aws.RequestChecksumCalculationWhenRequired,
			ResponseChecksumValidation: aws.ResponseChecksumValidationWhenRequired,
			HTTPClient:                 &http.Client{Timeout: timeout},
		}),
	}
}

func (b *Bucket) Writable() bool {
	return b != nil && !b.readOnly
}

func (b *Bucket) Put(ctx context.Context, key string, data []byte) error {
	_, err := b.client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:      aws.String(photos),
		Key:         aws.String(key),
		Body:        bytes.NewReader(data),
		ContentType: aws.String("image/jpeg"),
	})
	return err
}

func (b *Bucket) Get(ctx context.Context, key string) ([]byte, error) {
	if b == nil {
		return nil, ErrMissing
	}
	out, err := b.client.GetObject(ctx, &s3.GetObjectInput{Bucket: aws.String(photos), Key: aws.String(key)})
	var none *types.NoSuchKey
	if errors.As(err, &none) {
		return nil, ErrMissing
	}
	if err != nil {
		return nil, err
	}
	defer out.Body.Close()
	return io.ReadAll(out.Body)
}

func (b *Bucket) Delete(ctx context.Context, key string) error {
	_, err := b.client.DeleteObject(ctx, &s3.DeleteObjectInput{Bucket: aws.String(photos), Key: aws.String(key)})
	return err
}
