<?php
/**
 * Contact form handler (no plugin needed).
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'admin_post_nopriv_sk_contact', 'sk_handle_contact' );
add_action( 'admin_post_sk_contact', 'sk_handle_contact' );

function sk_handle_contact() {
	$back = wp_get_referer() ? wp_get_referer() : home_url( '/' );
	$back = remove_query_arg( 'sk', $back );

	$nonce = isset( $_POST['sk_nonce'] ) ? sanitize_text_field( wp_unslash( $_POST['sk_nonce'] ) ) : '';
	if ( ! wp_verify_nonce( $nonce, 'sk_contact' ) ) {
		wp_safe_redirect( add_query_arg( 'sk', 'err', $back ) );
		exit;
	}
	// Honeypot: real visitors leave this empty.
	if ( ! empty( $_POST['website'] ) ) {
		wp_safe_redirect( add_query_arg( 'sk', 'sent', $back ) );
		exit;
	}

	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : 'x';
	$key = 'sk_contact_' . md5( $ip );
	if ( get_transient( $key ) ) {
		wp_safe_redirect( add_query_arg( 'sk', 'wait', $back ) );
		exit;
	}

	$name    = isset( $_POST['name'] ) ? sanitize_text_field( wp_unslash( $_POST['name'] ) ) : '';
	$email   = isset( $_POST['email'] ) ? sanitize_email( wp_unslash( $_POST['email'] ) ) : '';
	$topic   = isset( $_POST['topic'] ) ? sanitize_text_field( wp_unslash( $_POST['topic'] ) ) : '';
	$order   = isset( $_POST['order'] ) ? sanitize_text_field( wp_unslash( $_POST['order'] ) ) : '';
	$message = isset( $_POST['message'] ) ? sanitize_textarea_field( wp_unslash( $_POST['message'] ) ) : '';

	if ( strlen( $name ) < 2 || ! is_email( $email ) || strlen( $message ) < 5 ) {
		wp_safe_redirect( add_query_arg( 'sk', 'invalid', $back ) );
		exit;
	}

	$subject = sprintf( '[%s] %s from %s', wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ), $topic ? $topic : 'Message', $name );
	$body    = "Name: $name\nEmail: $email\nTopic: $topic\nOrder number: $order\n\n$message\n";
	$headers = array( 'Reply-To: ' . $name . ' <' . $email . '>' );
	$sent    = wp_mail( get_option( 'admin_email' ), $subject, $body, $headers );

	set_transient( $key, 1, 30 );
	wp_safe_redirect( add_query_arg( 'sk', $sent ? 'sent' : 'fail', $back ) );
	exit;
}
